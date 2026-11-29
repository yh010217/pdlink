import { randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, renameSync } from 'node:fs';
import { lstat, mkdir, readdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { findSpecReferences } from './commentParser';
import { COMMENT_INDEX_PATH, editCommentIndex } from './commentIndexFormat';
import { languageOfSourceFile } from './mapping/mappingFile';

const EXCLUDED_DIRECTORIES = new Set([
  '.git', '.devpbara', '.gradle', '.cache', '.venv', 'venv', '__pycache__', 'node_modules',
  'build', 'dist', 'out', 'target', 'coverage',
]);

export function repoPath(root: string, path: string): string {
  return relative(root, path).split(sep).join('/');
}

export function isSourceLocation(path: string): boolean {
  return !path.includes('\\') && !/^[a-z][\w+.-]*:/i.test(path) &&
    !path.split('/').some((part) => part === '..' || EXCLUDED_DIRECTORIES.has(part.toLowerCase()));
}

export function isManagedSource(path: string): boolean {
  return isSourceLocation(path) && !!languageOfSourceFile(path);
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

async function statIfExists(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if (!isMissing(error)) throw error;
    return undefined;
  }
}

export async function findRepository(directory: string): Promise<string | undefined> {
  for (;;) {
    const marker = await statIfExists(join(directory, '.git'));
    if (marker?.isDirectory() || marker?.isFile()) return directory;
    const parent = dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}

export async function scanSources(root: string, scope: string) {
  const files = new Set<string>();
  const skipped: string[] = [];
  async function scan(path: string): Promise<void> {
    const file = repoPath(root, path);
    if (!isSourceLocation(file)) return;
    const stat = await statIfExists(path);
    if (path === scope && file && stat && !stat.isSymbolicLink()) {
      // An old spelling can still resolve after a Windows case-only rename.
      const [actualRoot, actualPath] = await Promise.all([realpath(root), realpath(path)]);
      if (repoPath(actualRoot, actualPath) !== file) {
        skipped.push(file);
        return;
      }
    }
    if (stat?.isDirectory()) {
      // A nested checkout owns its own index (including submodules with a .git file).
      if (file && await statIfExists(join(path, '.git'))) {
        skipped.push(file);
        return;
      }
      for (const child of await readdir(path)) await scan(join(path, child));
    } else if (stat?.isFile() && isManagedSource(file)) {
      const bytes = await readFile(path);
      const utf16le = bytes[0] === 0xff && bytes[1] === 0xfe;
      const utf16be = bytes[0] === 0xfe && bytes[1] === 0xff;
      const text = new TextDecoder(utf16le ? 'utf-16le' : utf16be ? 'utf-16be' : 'utf-8').decode(bytes);
      if (findSpecReferences(text).length) files.add(file);
    } else if (stat && !stat.isFile()) {
      skipped.push(file);
    }
  }
  await scan(scope);
  return { files, skipped };
}

function readIndex(path: string): Buffer | undefined {
  const directory = lstatSync(dirname(path), { throwIfNoEntry: false });
  if (!directory) return undefined;
  if (!directory.isDirectory()) throw new Error('.devpbara가 일반 디렉터리가 아닙니다.');
  const file = lstatSync(path, { throwIfNoEntry: false });
  if (!file) return undefined;
  if (!file.isFile()) throw new Error('주석 인덱스가 일반 파일이 아닙니다.');
  return readFileSync(path);
}

/** Replace the index atomically after checking the editor and the on-disk snapshot. */
export async function updateIndex(
  root: string,
  update: (files: Set<string>) => void,
  checkEditor: () => void,
): Promise<void> {
  const path = join(root, COMMENT_INDEX_PATH);
  checkEditor();
  const original = readIndex(path);
  const text = original && new TextDecoder('utf-8', { fatal: true }).decode(original);
  const next = editCommentIndex(text, update);
  if (next === undefined) return;

  const directory = dirname(path);
  await mkdir(directory, { recursive: true });
  const temporary = join(directory, `.comment-index.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, next, { flag: 'wx' });
    checkEditor();
    const current = readIndex(path);
    if (current ? !original?.equals(current) : original !== undefined) {
      throw new Error('주석 인덱스가 갱신 중에 변경되었습니다. 다시 저장하거나 재구성해 주세요.');
    }
    renameSync(temporary, path);
  } finally {
    await unlink(temporary).catch((error: unknown) => {
      if (!isMissing(error)) throw error;
    });
  }
}
