import { execFile } from 'node:child_process';
import { lstat, mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import * as vscode from 'vscode';
import { errorMessage } from './api';
import { serverUrl } from './config';

const exec = promisify(execFile);
const TARGET = /^(?:SPEC-[1-9]\d{0,18}|SPACE-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/;
const COMMIT = /^commit-([a-f0-9]{40}|[a-f0-9]{64})\.json$/;
const MR = /^mr-([1-9]\d{0,18})\.json$/;
const MAX_FILE_BYTES = 32_768;

interface Repository {
  rootUri: vscode.Uri;
  log(options: { maxEntries: number }): Promise<{ hash: string; message: string }[]>;
}

interface GitExtension {
  enabled: boolean;
  getAPI(version: 1): { repositories: Repository[]; git: { path: string } };
}

interface LinkFile {
  version: 1;
  targets: string[];
}

export function registerChangeLinks(context: vscode.ExtensionContext) {
  const run = (operation: () => Promise<void>) => async () => {
    try {
      if (!vscode.workspace.isTrusted) throw new Error('신뢰하는 작업 영역에서 Git 변경을 확인할 수 있습니다.');
      await operation();
    } catch (error) {
      void vscode.window.showErrorMessage(`DEV-P-BARA: ${errorMessage(error)}`);
    }
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('devpbara.linkCommit', run(linkCommit)),
    vscode.commands.registerCommand('devpbara.linkMergeRequest', run(linkMergeRequest)),
    vscode.commands.registerCommand('devpbara.browseChanges', (target?: string) => run(() => browse(target))()),
  );
}

async function gitApi() {
  const extension = vscode.extensions.getExtension<GitExtension>('vscode.git');
  const git = await extension?.activate();
  if (!git?.enabled) throw new Error('VS Code의 기본 Git 확장을 켜 주세요.');
  return git.getAPI(1);
}

async function pickRepository() {
  const api = await gitApi();
  if (!api.repositories.length) throw new Error('열려 있는 Git 저장소가 없습니다.');
  if (api.repositories.length === 1) return api.repositories[0];
  const choice = await vscode.window.showQuickPick(api.repositories.map(repository => ({
    label: basename(repository.rootUri.fsPath), description: repository.rootUri.fsPath, repository,
  })), { placeHolder: '변경 기록을 관리할 Git 저장소' });
  return choice?.repository;
}

async function linkCommit() {
  const repository = await pickRepository();
  if (!repository) return;
  const history = await repository.log({ maxEntries: 100 });
  if (!history.length) throw new Error('기록된 커밋이 없습니다.');
  const selected = await vscode.window.showQuickPick(history.map(commit => ({
    label: commit.message.split(/\r?\n/, 1)[0], description: commit.hash.slice(0, 8), sha: commit.hash,
  })), { placeHolder: 'SPEC 또는 Space에 연결할 최근 커밋' });
  if (selected) await link(repository, `commit-${selected.sha.toLowerCase()}.json`);
}

async function linkMergeRequest() {
  const repository = await pickRepository();
  if (!repository) return;
  const input = await vscode.window.showInputBox({
    prompt: '이 저장소의 GitLab MR 번호 (예: !91)',
    validateInput: value => /^!?[1-9]\d{0,18}$/.test(value.trim()) ? undefined : 'MR 번호를 입력하세요.',
  });
  if (input) await link(repository, `mr-${input.trim().replace(/^!/, '')}.json`);
}

async function link(repository: Repository, file: string) {
  if (!COMMIT.test(file) && !MR.test(file)) throw new Error('올바른 변경 참조가 아닙니다.');
  const input = await vscode.window.showInputBox({
    prompt: '연결할 SPEC·Space ID (여러 개는 쉼표로 구분)',
    placeHolder: 'SPEC-51, SPACE-…',
    validateInput: value => splitTargets(value).every(id => TARGET.test(id)) ? undefined : '올바른 SPEC·Space ID를 입력하세요.',
  });
  if (!input) return;

  const directory = await changesDirectory(repository.rootUri.fsPath, true);
  const path = join(directory!, file);
  if (vscode.workspace.textDocuments.some(document => document.uri.fsPath === path && document.isDirty)) {
    throw new Error('편집 중인 연결 파일을 먼저 저장하세요.');
  }
  const lock = `${path}.lock`;
  await writeFile(lock, '', { flag: 'wx' });
  let moved = false;
  try {
    const current = await readLink(path) ?? { version: 1, targets: [] };
    const targets = [...new Set([...current.targets, ...splitTargets(input)])].sort();
    if (targets.length !== new Set(current.targets).size) {
      const json = JSON.stringify({ ...current, targets }, null, 2) + '\n';
      if (Buffer.byteLength(json) > MAX_FILE_BYTES) throw new Error('변경 연결 파일이 너무 큽니다.');
      await writeFile(lock, json);
      await rename(lock, path);
      moved = true;
    }
    void vscode.window.showInformationMessage(`DEV-P-BARA: .devpbara/changes/${file}에 연결을 기록했습니다.`);
  } finally {
    if (!moved) await unlink(lock).catch(error => { if (!missing(error)) throw error; });
  }
}

async function browse(target?: string) {
  const input = target && TARGET.test(target) ? target : await vscode.window.showInputBox({
    prompt: '관련 변경을 찾을 SPEC 또는 Space ID',
    validateInput: value => TARGET.test(value.trim()) ? undefined : 'SPEC 또는 Space ID를 입력하세요.',
  });
  if (!input) return;
  const id = input.trim();
  const api = await gitApi();
  const items = [];
  let invalid = 0;
  for (const repository of api.repositories) {
    const root = repository.rootUri.fsPath;
    const directory = await changesDirectory(root, false);
    if (!directory) continue;
    for (const file of await readdir(directory)) {
      const sha = COMMIT.exec(file)?.[1];
      const iid = MR.exec(file)?.[1];
      if (!sha && !iid) continue;
      try {
        if (!(await readLink(join(directory, file)))?.targets.includes(id)) continue;
      } catch {
        invalid++;
        continue;
      }
      const title = sha ? await git(api.git.path, root, ['show', '-s', '--format=%s', sha, '--']).catch(() => '') : '';
      items.push({ label: title.trim() || (sha ? sha.slice(0, 8) : `MR !${iid}`),
        description: `${basename(root)} · ${sha?.slice(0, 8) ?? `!${iid}`}`, sha, root });
    }
  }
  if (invalid) void vscode.window.showWarningMessage(`DEV-P-BARA: 읽지 못한 변경 연결 파일 ${invalid}개를 건너뛰었습니다.`);
  if (!items.length) {
    void vscode.window.showInformationMessage(`DEV-P-BARA: ${id}의 로컬 연결이 없습니다.`);
    return;
  }
  const choice = await vscode.window.showQuickPick(items, { placeHolder: `${id} · 저장소의 관련 변경` });
  if (!choice) return;
  if (choice.sha) {
    const diff = await git(api.git.path, choice.root, [
      'show', '--no-ext-diff', '--no-textconv', '--no-color', '--diff-merges=first-parent', choice.sha, '--',
    ]);
    const document = await vscode.workspace.openTextDocument({ language: 'diff', content: diff });
    await vscode.window.showTextDocument(document, vscode.ViewColumn.Beside);
  } else {
    const path = id.startsWith('SPEC-') ? `/view/${id}` : `/spaces/${id}`;
    await vscode.env.openExternal(vscode.Uri.parse(`${serverUrl()}${path}`));
  }
}

function splitTargets(text: string): string[] {
  return text.split(',').map(id => id.trim());
}

function git(binary: string, root: string, args: string[]): Promise<string> {
  return exec(binary, ['--no-pager', ...args], { cwd: root, maxBuffer: 8 * 1024 * 1024, timeout: 15_000 })
    .then(result => result.stdout);
}

async function changesDirectory(root: string, create: boolean): Promise<string | undefined> {
  let path = root;
  for (const segment of ['.devpbara', 'changes']) {
    path = join(path, segment);
    if (create) await mkdir(path).catch(error => { if (error.code !== 'EEXIST') throw error; });
    const info = await lstat(path).catch(error => { if (!missing(error)) throw error; });
    if (!info) return undefined;
    if (!info.isDirectory()) throw new Error(`${segment} 경로가 일반 디렉터리가 아닙니다.`);
  }
  return path;
}

async function readLink(path: string): Promise<LinkFile | undefined> {
  const info = await lstat(path).catch(error => { if (!missing(error)) throw error; });
  if (!info) return undefined;
  if (!info.isFile() || info.size > MAX_FILE_BYTES) throw new Error('연결 파일의 종류나 크기가 올바르지 않습니다.');
  const data = JSON.parse(await readFile(path, 'utf8')) as LinkFile | null;
  if (data?.version !== 1 || !Array.isArray(data.targets) || data.targets.some(id => typeof id !== 'string' || !TARGET.test(id))) {
    throw new Error('연결 파일의 버전이나 대상 ID가 올바르지 않습니다.');
  }
  return data;
}

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}
