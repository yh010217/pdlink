import { basename, dirname, join } from 'node:path';
import * as vscode from 'vscode';
import { errorMessage } from './api';
import { findRepository, isManagedSource, isSourceLocation, repoPath, scanSources, updateIndex } from './commentIndexFiles';
import { COMMENT_INDEX_PATH } from './commentIndexFormat';

function pathKey(path: string): string {
  return process.platform === 'win32' ? path.toLowerCase() : path;
}

function coversPath(scope: string, file: string): boolean {
  return file === scope || file.startsWith(`${scope}/`);
}

/** Local Git repositories share one queue per index, including rebuilds. */
export class CommentIndex implements vscode.Disposable {
  private readonly queuedSaves = new WeakMap<vscode.TextDocument, number>();
  private readonly pending = new Map<string, Promise<void>>();
  private readonly subscriptions: vscode.Disposable[];
  private disposed = false;

  constructor() {
    this.subscriptions = [
      vscode.workspace.onDidChangeTextDocument(({ document, contentChanges }) => {
        if (contentChanges.length) this.queuedSaves.delete(document);
      }),
      vscode.workspace.onDidSaveTextDocument((document) => this.run(() => this.syncSavedDocument(document))),
      vscode.workspace.onDidRenameFiles(({ files }) => {
        const paths = files.flatMap(({ oldUri, newUri }) => [
          { uri: oldUri, scan: pathKey(oldUri.fsPath) !== pathKey(newUri.fsPath) },
          { uri: newUri, scan: true },
        ]);
        return this.run(() => this.syncPaths(paths));
      }),
      vscode.workspace.onDidDeleteFiles(({ files }) =>
        this.run(() => this.syncPaths(files.map((uri) => ({ uri, scan: true }))))),
      vscode.commands.registerCommand('devpbara.rebuildCommentIndex', () => this.run(() => this.rebuild())),
    ];
  }

  dispose(): void {
    this.disposed = true;
    this.subscriptions.forEach((subscription) => subscription.dispose());
  }

  private async run(task: () => Promise<void>): Promise<void> {
    try {
      await task();
    } catch (error) {
      if (!this.disposed) void vscode.window.showErrorMessage(`DEV-P-BARA 주석 인덱스: ${errorMessage(error)}`);
    }
  }

  private async enqueue(root: string, task: () => Promise<void>): Promise<void> {
    const key = pathKey(root);
    const next = (this.pending.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => {
      if (this.disposed) return;
      try {
        await task();
      } catch (error) {
        throw new Error(`${root}: ${errorMessage(error)}`, { cause: error });
      }
    });
    this.pending.set(key, next);
    try {
      await next;
    } finally {
      if (this.pending.get(key) === next) this.pending.delete(key);
    }
  }

  private async repositoryFor(uri: vscode.Uri): Promise<string | undefined> {
    if (uri.scheme === 'file' && vscode.workspace.getWorkspaceFolder(uri)) {
      return findRepository(dirname(uri.fsPath));
    }
    return undefined;
  }

  private async syncSavedDocument(document: vscode.TextDocument): Promise<void> {
    if (document.uri.scheme !== 'file' || !isManagedSource(basename(document.uri.fsPath))) return;
    const version = document.version;
    if (this.queuedSaves.has(document)) return;
    this.queuedSaves.set(document, version);
    try {
      const uri = document.uri;
      const root = await this.repositoryFor(uri);
      if (!root) return;
      const path = repoPath(root, uri.fsPath);
      if (!isManagedSource(path)) return;
      await this.enqueue(root, async () => {
        // Read the latest saved bytes when queued behind other saves or a rebuild.
        const { files: found, skipped } = await scanSources(root, uri.fsPath);
        if (skipped.length) return;
        await this.update(root, (files) => {
          if (found.has(path)) files.add(path);
          else files.delete(path);
        });
      });
    } finally {
      if (this.queuedSaves.get(document) === version) this.queuedSaves.delete(document);
    }
  }

  private async syncPaths(changes: { uri: vscode.Uri; scan: boolean }[]): Promise<void> {
    const scopes = new Map<string, { root: string; paths: Map<string, boolean> }>();
    for (const { uri, scan } of changes) {
      const root = await this.repositoryFor(uri);
      if (!root) continue;
      const key = pathKey(root);
      const scope = scopes.get(key) ?? { root, paths: new Map<string, boolean>() };
      const path = repoPath(scope.root, uri.fsPath);
      if (!path || !isSourceLocation(path)) continue;
      scopes.set(key, scope);
      scope.paths.set(path, scan);
    }
    await Promise.all([...scopes.values()].map(({ root, paths }) => this.enqueue(root, async () => {
      const found = new Set<string>();
      const skipped: string[] = [];
      for (const [path, scan] of paths) {
        // For case-only renames, the old spelling can still resolve on disk.
        if (!scan) continue;
        const result = await scanSources(root, join(root, path));
        for (const file of result.files) found.add(file);
        skipped.push(...result.skipped);
      }
      await this.update(root, (files) => {
        const changed = [...paths.keys()];
        for (const file of files) {
          if (isManagedSource(file) && changed.some((path) => coversPath(path, file)) &&
              !skipped.some((path) => coversPath(path, file))) {
            files.delete(file);
          }
        }
        for (const file of found) files.add(file);
      });
    })));
  }

  private async rebuild(): Promise<void> {
    const roots = new Map<string, string>();
    const active = vscode.window.activeTextEditor?.document.uri;
    if (active) {
      const root = await this.repositoryFor(active);
      if (root) roots.set(pathKey(root), root);
    }
    for (const folder of vscode.workspace.workspaceFolders ?? []) {
      if (folder.uri.scheme !== 'file') continue;
      const root = await findRepository(folder.uri.fsPath);
      if (root && !roots.has(pathKey(root))) roots.set(pathKey(root), root);
    }
    if (!roots.size) throw new Error('Git 저장소 폴더를 열거나 저장소의 소스 파일을 활성화해 주세요.');

    const choices = [...roots.values()];
    const root = choices.length === 1 ? choices[0] :
      await vscode.window.showQuickPick(choices, { placeHolder: '주석 인덱스를 다시 만들 Git 저장소' });
    if (!root) return;

    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'DEV-P-BARA: 주석 인덱스 재구성 중…' },
      () => this.enqueue(root, async () => {
        const { files: found, skipped } = await scanSources(root, root);
        await this.update(root, (files) => {
          for (const file of files) {
            if (isManagedSource(file) && !skipped.some((path) => coversPath(path, file))) files.delete(file);
          }
          for (const file of found) files.add(file);
        });
        if (!this.disposed) void vscode.window.showInformationMessage(`DEV-P-BARA: 주석 파일 ${found.size}개를 확인했습니다.`);
      }),
    );
  }

  private async update(root: string, change: (files: Set<string>) => void): Promise<void> {
    if (this.disposed) return;
    const key = pathKey(join(root, COMMENT_INDEX_PATH));
    const editor = () => vscode.workspace.textDocuments.find((document) =>
      document.uri.scheme === 'file' && pathKey(document.uri.fsPath) === key);
    const original = editor();
    const version = original?.version;
    await updateIndex(root, change, () => {
      if (this.disposed) throw new Error('확장이 종료되어 인덱스 갱신을 중단했습니다.');
      const current = editor();
      if (current?.isDirty || current !== original || current?.version !== version) {
        throw new Error('열린 comment-index.json의 편집을 마친 뒤 다시 저장하거나 재구성해 주세요.');
      }
    });
  }
}
