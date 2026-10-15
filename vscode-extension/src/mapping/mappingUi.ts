import * as vscode from 'vscode';
import { DevpbaraApi, errorMessage } from '../api';
import { SpecCache } from '../specCache';
import { SpecPanel } from '../specPanel';
import { declarationNear, listDeclarations, symbolForMapping } from './declarations';
import { languageOfSourceFile, mappingFileLanguage, statusMessage } from './mappingFile';
import { MappingFileEntry, MappingIndex, relativePath, ResolvedLink } from './mappingIndex';
import { MappingLensProvider } from './mappingLens';
import { editMapping, sameLink } from './mappingWriter';

type TreeNode = { spec: string } | ResolvedLink | { error: string; entry: MappingFileEntry };
const isLink = (node: TreeNode): node is ResolvedLink => 'link' in node;

/** Local mappings: one index shared by CodeLens, tree, diagnostics and editing commands. */
export class MappingUi implements vscode.TreeDataProvider<TreeNode>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  private readonly diagnostics = vscode.languages.createDiagnosticCollection('devpbara-mapping');
  private readonly index = new MappingIndex();
  private readonly lens: MappingLensProvider;
  private readonly disposables: vscode.Disposable[] = [];
  private links: ResolvedLink[] = [];
  private timer?: ReturnType<typeof setTimeout>;
  private revision = 0;
  private disposed = false;

  constructor(private readonly cache: SpecCache, private readonly api: DevpbaraApi, private readonly panel: SpecPanel) {
    this.lens = new MappingLensProvider(this.index, cache);
    this.disposables.push(
      this.index, this.lens, this.changed, this.diagnostics,
      vscode.languages.registerCodeLensProvider({ scheme: 'file' }, this.lens),
      vscode.window.createTreeView('devpbara.mappings', { treeDataProvider: this }),
      this.index.onDidChange(() => this.refresh()),
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (this.isMapping(e.document.uri)) void this.index.reload(e.document.uri).then(() => this.refresh());
        else if (languageOfSourceFile(e.document.uri.path)) this.refresh();
      }),
      vscode.workspace.onDidCloseTextDocument((d) => {
        if (this.isMapping(d.uri)) void this.index.reload(d.uri).then(() => this.refresh());
        else this.refresh();
      }),
      vscode.commands.registerCommand('devpbara.addMapping', () => this.run(() => this.add())),
      vscode.commands.registerCommand('devpbara.removeMapping', (node?: TreeNode) => this.run(() => this.remove(node && isLink(node) ? node : undefined))),
      vscode.commands.registerCommand('devpbara.chooseMapping', (links: ResolvedLink[]) => this.run(() => this.choose(links))),
      vscode.commands.registerCommand('devpbara.navigateMapping', (node: ResolvedLink) => this.run(() => this.navigate(node))),
    );
    const watcher = vscode.workspace.createFileSystemWatcher('**/*.{java,js,jsx,mjs,cjs,ts,tsx,mts,cts,py}');
    this.disposables.push(watcher);
    watcher.onDidChange(() => this.refresh(), undefined, this.disposables);
    watcher.onDidCreate(() => this.refresh(), undefined, this.disposables);
    watcher.onDidDelete(() => this.refresh(), undefined, this.disposables);
    this.refresh();
  }

  private isMapping(uri: vscode.Uri): boolean {
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    if (!folder) return false;
    const parts = relativePath(folder, uri).split('/');
    return parts.length === 2 && parts[0] === '.devpbara' && !!mappingFileLanguage(parts[1]);
  }

  refresh() {
    if (this.disposed) return;
    const revision = ++this.revision;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.index.resolveAll().then((links) => {
        if (this.disposed || revision !== this.revision) return;
        this.links = links;
        this.updateDiagnostics();
        this.changed.fire();
        this.lens.refresh();
      }).catch((e: unknown) => { console.error('DEV-P-BARA mappings:', errorMessage(e)); });
    }, 250);
    this.lens.refresh();
  }

  getChildren(node?: TreeNode): TreeNode[] {
    if (!node) return [
      ...this.index.files().filter((e) => e.parsed.error).map((entry) => ({ entry, error: entry.parsed.error! })),
      ...[...new Set(this.links.map((r) => r.link.spec))].sort().map((spec) => ({ spec })),
    ];
    return 'spec' in node ? this.links.filter((r) => r.link.spec === node.spec) : [];
  }

  async getTreeItem(node: TreeNode): Promise<vscode.TreeItem> {
    if ('spec' in node) {
      const result = await this.cache.get(node.spec);
      const label = result.kind === 'found' ? `${node.spec} · ${result.spec.name}` : node.spec;
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.Expanded);
      item.description = result.kind === 'found' ? (result.spec.deleted ? '삭제된 스펙' : '') :
        result.kind === 'unauthorized' ? '로그인 필요' : result.kind === 'notFound' ? '없는 스펙' : '조회 실패';
      item.iconPath = new vscode.ThemeIcon('references');
      return item;
    }
    if ('error' in node) {
      const item = new vscode.TreeItem(`${node.entry.fileName} · 형식 오류`);
      item.tooltip = node.error;
      item.iconPath = new vscode.ThemeIcon('warning');
      item.command = { title: '매핑 파일 열기', command: 'vscode.open', arguments: [node.entry.uri] };
      return item;
    }
    const item = new vscode.TreeItem(node.link.symbol ?? node.link.file);
    item.description = `${node.link.file}${node.line ? `:${node.line}` : ''}${node.status !== 'OK' ? ` · ${statusMessage(node.status)}` : ''}`;
    item.tooltip = `${node.entry.folder.name} / .devpbara/${node.entry.fileName}\n${node.link.note ?? ''}\n${statusMessage(node.status)}`;
    item.iconPath = new vscode.ThemeIcon(node.status === 'OK' ? 'symbol-method' : 'warning');
    item.contextValue = 'devpbaraMapping';
    item.command = { title: '코드 위치 열기', command: 'devpbara.navigateMapping', arguments: [node] };
    return item;
  }

  private updateDiagnostics() {
    this.diagnostics.clear();
    for (const entry of this.index.files()) {
      const issues: vscode.Diagnostic[] = [];
      const add = (message: string, index?: number) => {
        const diagnostic = new vscode.Diagnostic(this.entryRange(entry.text, index), message, vscode.DiagnosticSeverity.Warning);
        diagnostic.source = 'DEV-P-BARA';
        issues.push(diagnostic);
      };
      if (entry.parsed.error) add(entry.parsed.error);
      for (const invalid of entry.parsed.invalid) add(invalid.reason, invalid.index);
      for (const r of this.links) if (r.entry === entry && r.status !== 'OK') add(`${r.link.spec}: ${statusMessage(r.status)}`, r.link.index);
      this.diagnostics.set(entry.uri, issues);
    }
  }

  private entryRange(text: string, index?: number): vscode.Range {
    // A stable range on the entry's spec field, falling back to file start for malformed JSON.
    const matches = [...text.matchAll(/"spec"\s*:/g)];
    const offset = index === undefined ? 0 : matches[index]?.index ?? 0;
    const prefix = text.slice(0, offset).split('\n');
    const line = prefix.length - 1;
    const char = prefix[line].length;
    return new vscode.Range(line, char, line, char + (offset ? 6 : 0));
  }

  private async choose(links: ResolvedLink[]) {
    const items = await Promise.all(links.map(async (ref) => {
      const result = await this.cache.get(ref.link.spec);
      return {
        label: result.kind === 'found' ? `${ref.link.spec} · ${result.spec.name}${result.spec.deleted ? ' (삭제됨)' : ''}` :
          `${ref.link.spec} · ${result.kind === 'unauthorized' ? '로그인 필요' : result.kind === 'notFound' ? '없는 스펙' : '조회 실패'}`,
        description: ref.link.note, detail: `${ref.link.file} · ${ref.link.symbol ?? '파일 전체'}`, ref, result,
      };
    }));
    const selected = await vscode.window.showQuickPick(items, { title: '연결된 기획서' });
    if (!selected) return;
    const action = await vscode.window.showQuickPick(['패널에서 보기', '연결 삭제'], { title: selected.label });
    if (action === '연결 삭제') await this.remove(selected.ref);
    if (action === '패널에서 보기') {
      if (selected.result.kind === 'unauthorized') await vscode.commands.executeCommand('devpbara.login');
      else this.panel.show(selected.ref.link.spec);
    }
  }

  private async navigate(node: ResolvedLink) {
    // Resolve again: edits may have moved or removed the declaration since the tree was rendered.
    const latest = (await this.index.resolveAll()).find((r) => r.entry.uri.toString() === node.entry.uri.toString() && sameLink(r.link, node.link));
    if (latest?.status === 'OK') {
      const uri = vscode.Uri.joinPath(latest.entry.folder.uri, ...latest.link.file.split('/'));
      const line = Math.max(0, latest.line! - 1);
      await vscode.window.showTextDocument(uri, { selection: new vscode.Range(line, 0, line, 0) });
    } else await vscode.window.showTextDocument(node.entry.uri);
  }

  private async add() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) throw new Error('연결할 코드 파일을 먼저 여세요.');
    const document = editor.document;
    const folder = vscode.workspace.getWorkspaceFolder(document.uri);
    const language = languageOfSourceFile(document.uri.path);
    if (!folder || document.uri.scheme !== 'file' || !language) throw new Error('워크스페이스의 Java / JS / TS / Python 파일에서 실행하세요.');
    const declarations = listDeclarations(language, document.getText());
    const nearest = declarationNear(declarations, editor.selection.active.line + 1);
    const options = [
      ...declarations.map((decl) => ({ label: decl.symbol, description: `${decl.line}줄`, decl })),
      { label: '파일 전체', description: '1줄', decl: undefined },
    ];
    if (nearest) options.sort((a, b) => Number(b.decl === nearest) - Number(a.decl === nearest));
    const selected = await vscode.window.showQuickPick(options, { title: '연결할 선언 선택 (커서 근처가 첫 항목)' });
    if (!selected) return;
    const spec = await vscode.window.showInputBox({ prompt: '연결할 SPEC ID', placeHolder: 'SPEC-104', validateInput: (v) => /^SPEC-\d+$/.test(v.trim()) ? undefined : 'SPEC-숫자 형식' });
    if (!spec) return;
    const lookup = await this.api.lookupSpec(spec.trim());
    if (lookup.kind !== 'found') throw new Error(lookup.kind === 'unauthorized' ? 'DEV-P-BARA에 로그인해 주세요.' : lookup.kind === 'notFound' ? '없는 스펙입니다.' : lookup.message);
    const accepted = await vscode.window.showQuickPick(['연결', '취소'], { title: `${spec.trim()} · ${lookup.spec.name}${lookup.spec.deleted ? ' (삭제된 스펙)' : ''}` });
    if (accepted !== '연결') return;
    const note = await vscode.window.showInputBox({ prompt: '개발자 메모 (선택)', value: '' });
    if (note === undefined) return;
    await this.index.whenReady();
    const existing = this.index.files().filter((e) => e.folder.uri.toString() === folder.uri.toString() && e.parsed.language === language);
    const names = [...new Set([`${language}.json`, ...existing.map((e) => e.fileName)])];
    const fileName = names.length === 1 ? names[0] : await vscode.window.showQuickPick(names, { title: '저장할 매핑 파일' });
    if (!fileName) return;
    const uri = vscode.Uri.joinPath(folder.uri, '.devpbara', fileName);
    const link = {
      spec: spec.trim(), file: relativePath(folder, document.uri),
      ...(selected.decl ? { symbol: symbolForMapping(language, declarations, selected.decl) } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    await this.write(uri, (links) => links.some((l) => sameLink(l, link)) ? links : [...links, link], true);
  }

  private async remove(ref?: ResolvedLink) {
    if (!ref) {
      const selected = await vscode.window.showQuickPick(this.links.map((r) => ({ label: r.link.spec, description: `${r.link.file} · ${r.link.symbol ?? '파일 전체'}`, ref: r })), { title: '삭제할 연결' });
      ref = selected?.ref;
    }
    if (!ref) return;
    const link = ref.link;
    await this.write(ref.entry.uri, (links) => links.filter((l) => !sameLink(l, link)));
  }

  private async write(uri: vscode.Uri, change: (links: unknown[]) => unknown[], create = false) {
    let document: vscode.TextDocument;
    try { document = await vscode.workspace.openTextDocument(uri); }
    catch (e) {
      if (!create) throw e;
      // Only create when genuinely absent; don't replace an unreadable existing file.
      try { await vscode.workspace.fs.stat(uri); throw e; }
      catch (statError) {
        if (!(statError instanceof vscode.FileSystemError) || statError.code !== 'FileNotFound') throw statError;
      }
      await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(uri, '..'));
      const edit = new vscode.WorkspaceEdit();
      edit.createFile(uri, { overwrite: false });
      edit.insert(uri, new vscode.Position(0, 0), '{"version":1,"links":[]}\n');
      if (!await vscode.workspace.applyEdit(edit)) throw new Error('매핑 파일을 만들지 못했습니다.');
      document = await vscode.workspace.openTextDocument(uri);
    }
    const text = editMapping(document.getText(), change);
    const edit = new vscode.WorkspaceEdit();
    edit.replace(uri, new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length)), text);
    if (!await vscode.workspace.applyEdit(edit)) throw new Error('매핑 변경을 적용하지 못했습니다.');
    if (!await document.save()) throw new Error('매핑 파일을 저장하지 못했습니다.');
    await this.index.reload(uri);
    this.refresh();
  }

  private async run(action: () => Promise<void>) {
    try { await action(); } catch (e) { void vscode.window.showErrorMessage(`DEV-P-BARA: ${errorMessage(e)}`); }
  }

  dispose() {
    this.disposed = true;
    ++this.revision;
    if (this.timer) clearTimeout(this.timer);
    for (const d of this.disposables) d.dispose();
  }
}
