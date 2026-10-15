import * as vscode from 'vscode';
import { listDeclarations, resolveSymbol } from './declarations';
import {
  languageAllowsFile,
  MAPPING_DIR,
  MappingLink,
  mappingFileLanguage,
  parseMappingFile,
  ParsedMappingFile,
} from './mappingFile';
import { Declaration, LinkStatus, SourceLanguage } from './types';

/** 매핑 파일 하나 (워크스페이스 폴더 루트의 `.devpbara/` 바로 아래) */
export interface MappingFileEntry {
  uri: vscode.Uri;
  folder: vscode.WorkspaceFolder;
  /** `java.json` 등 */
  fileName: string;
  parsed: ParsedMappingFile;
  /** 파일 텍스트 (경고 위치 계산·쓰기용) */
  text: string;
}

export interface ResolvedLink {
  link: MappingLink;
  entry: MappingFileEntry;
  status: LinkStatus;
  /** 1-base, status가 OK일 때만 */
  line?: number;
}

/**
 * 워크스페이스의 매핑 파일 색인 (T2-07). 파일 감시로 자동 갱신, 열린 문서는 저장 안 된 내용 기준으로 위치를 찾는다.
 */
export class MappingIndex implements vscode.Disposable {
  private readonly entries = new Map<string, MappingFileEntry>();
  private readonly watchers = new Map<string, vscode.FileSystemWatcher>();
  private readonly changed = new vscode.EventEmitter<void>();
  private readonly disposables: vscode.Disposable[] = [];
  readonly onDidChange = this.changed.event;
  private ready: Promise<void>;

  constructor() {
    this.ready = this.reloadAll();
    this.disposables.push(
      this.changed,
      vscode.workspace.onDidChangeWorkspaceFolders(() => {
        this.ready = this.reloadAll();
      }),
    );
  }

  /** 처음 읽기가 끝날 때까지 기다림 */
  whenReady(): Promise<void> {
    return this.ready;
  }

  files(): MappingFileEntry[] {
    return [...this.entries.values()].sort((a, b) => a.uri.toString().localeCompare(b.uri.toString()));
  }

  /** 문서(열린 편집기)의 연결 — 문서 텍스트로 바로 계산 */
  linksForDocument(document: vscode.TextDocument): ResolvedLink[] {
    const folder = vscode.workspace.getWorkspaceFolder(document.uri);
    if (!folder || document.uri.scheme !== 'file') return [];
    const relative = relativePath(folder, document.uri);
    const result: ResolvedLink[] = [];
    const declsByLanguage = new Map<SourceLanguage, Declaration[]>();
    for (const entry of this.entries.values()) {
      if (entry.folder.uri.toString() !== folder.uri.toString()) continue;
      for (const link of entry.parsed.links) {
        if (link.file !== relative) continue;
        result.push(resolveWith(entry, link, () => {
          const lang = entry.parsed.language;
          let decls = declsByLanguage.get(lang);
          if (!decls) {
            decls = listDeclarations(lang, document.getText());
            declsByLanguage.set(lang, decls);
          }
          return decls;
        }));
      }
    }
    return result;
  }

  /** 모든 연결 (트리·경고용) — 열린 문서는 그 내용, 아니면 디스크에서 읽음 */
  async resolveAll(): Promise<ResolvedLink[]> {
    await this.ready;
    const texts = new Map<string, string | undefined>();
    const readText = async (uri: vscode.Uri): Promise<string | undefined> => {
      const key = uri.toString();
      if (texts.has(key)) return texts.get(key);
      const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === key);
      let text: string | undefined;
      if (open) {
        text = open.getText();
      } else {
        try {
          text = new TextDecoder('utf-8').decode(await vscode.workspace.fs.readFile(uri));
        } catch {
          text = undefined;
        }
      }
      texts.set(key, text);
      return text;
    };

    const declCache = new Map<string, Declaration[]>();
    const result: ResolvedLink[] = [];
    for (const entry of this.files()) {
      for (const link of entry.parsed.links) {
        const lang = entry.parsed.language;
        if (!languageAllowsFile(lang, link.file)) {
          result.push({ link, entry, status: 'LANGUAGE_MISMATCH' });
          continue;
        }
        const uri = vscode.Uri.joinPath(entry.folder.uri, ...link.file.split('/'));
        const text = await readText(uri);
        if (text === undefined) {
          result.push({ link, entry, status: 'FILE_NOT_FOUND' });
          continue;
        }
        result.push(
          resolveWith(entry, link, () => {
            const key = `${lang}\n${uri.toString()}`;
            let decls = declCache.get(key);
            if (!decls) {
              decls = listDeclarations(lang, text);
              declCache.set(key, decls);
            }
            return decls;
          }),
        );
      }
    }
    return result;
  }

  /** 매핑 파일 하나 다시 읽기 */
  async reload(uri: vscode.Uri) {
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    const fileName = uri.path.slice(uri.path.lastIndexOf('/') + 1);
    const language = mappingFileLanguage(fileName);
    const key = uri.toString();
    if (!folder || !language) {
      this.entries.delete(key);
      return;
    }
    try {
      const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === key);
      const text = open ? open.getText() : new TextDecoder('utf-8').decode(await vscode.workspace.fs.readFile(uri));
      this.entries.set(key, { uri, folder, fileName, parsed: parseMappingFile(language, text), text });
    } catch {
      this.entries.delete(key);
    }
  }

  private async reloadAll() {
    this.entries.clear();
    for (const watcher of this.watchers.values()) watcher.dispose();
    this.watchers.clear();

    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      const pattern = new vscode.RelativePattern(folder, `${MAPPING_DIR}/*.json`);
      const watcher = vscode.workspace.createFileSystemWatcher(pattern);
      const onChange = async (uri: vscode.Uri) => {
        await this.reload(uri);
        this.changed.fire();
      };
      watcher.onDidCreate(onChange);
      watcher.onDidChange(onChange);
      watcher.onDidDelete((uri) => {
        this.entries.delete(uri.toString());
        this.changed.fire();
      });
      this.watchers.set(folder.uri.toString(), watcher);

      const uris = await vscode.workspace.findFiles(pattern);
      await Promise.all(uris.map((uri) => this.reload(uri)));
    }
    this.changed.fire();
  }

  dispose() {
    for (const watcher of this.watchers.values()) watcher.dispose();
    this.watchers.clear();
    for (const d of this.disposables) d.dispose();
  }
}

/** 워크스페이스 폴더 기준 상대 경로 (`/` 구분) */
export function relativePath(folder: vscode.WorkspaceFolder, uri: vscode.Uri): string {
  const base = folder.uri.path.endsWith('/') ? folder.uri.path : `${folder.uri.path}/`;
  // Uri.path는 이미 디코딩된 경로
  return uri.path.startsWith(base) ? uri.path.slice(base.length) : uri.path;
}

function resolveWith(entry: MappingFileEntry, link: MappingLink, decls: () => Declaration[]): ResolvedLink {
  const lang = entry.parsed.language;
  if (!languageAllowsFile(lang, link.file)) return { link, entry, status: 'LANGUAGE_MISMATCH' };
  if (!link.symbol) return { link, entry, status: 'OK', line: 1 };
  const result = resolveSymbol(lang, decls(), link.symbol);
  return result.status === 'OK' ? { link, entry, status: 'OK', line: result.line } : { link, entry, status: result.status };
}
