import { createHash } from 'node:crypto';
import * as vscode from 'vscode';

const ERROR_TTL_MS = 30_000;
const TIMEOUT_MS = 10_000;
const MAX_FILES = 50;
/** 이보다 큰 이미지는 호버에 넣지 않는다 → 링크로 대체 */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
};

export type ImageLookup =
  | { kind: 'ok'; src: string }
  | { kind: 'tooLarge' }
  | { kind: 'error' };

interface Entry {
  promise: Promise<ImageLookup>;
  /** 성공은 세션 동안 유지(파일 key가 UUID라 내용 불변), 실패만 만료 */
  expiresAt: number;
  file?: vscode.Uri;
}

/**
 * 호버용 페이지 이미지 캐시 (T2-04, J-2-13).
 * VS Code 호버는 CSP로 `http:` 이미지를 막고, 마크다운이 10만 자를 넘으면 잘라서 큰 `data:` URI도 못 쓴다.
 * → 확장(Node)이 서명 URL을 직접 받아 확장 전용 저장소(globalStorage)에 파일로 두고 `file:` URI로 참조한다.
 * 저장소는 활성화 때마다 비우고, 최대 {@link MAX_FILES}개만 유지.
 */
export class PageImageCache {
  private readonly entries = new Map<string, Entry>();
  private readonly dir: vscode.Uri;
  private readonly ready: Promise<void>;

  constructor(storage: vscode.Uri) {
    this.dir = vscode.Uri.joinPath(storage, 'hover-images');
    this.ready = this.resetDir();
  }

  get(url: string): Promise<ImageLookup> {
    // 서명 쿼리(exp, sig)는 시간 구간마다 바뀌지만 파일 내용은 같다 → 경로만 키로
    const key = stripQuery(url);
    const now = Date.now();
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > now) {
      // 최근 사용 순서 유지
      this.entries.delete(key);
      this.entries.set(key, cached);
      return cached.promise;
    }

    const entry: Entry = { promise: Promise.resolve({ kind: 'error' }), expiresAt: Number.POSITIVE_INFINITY };
    entry.promise = this.download(url, key).then((result) => {
      if (result.kind === 'ok') entry.file = vscode.Uri.parse(result.src);
      else entry.expiresAt = Date.now() + ERROR_TTL_MS;
      return result;
    });
    this.entries.set(key, entry);
    this.evict();
    return entry.promise;
  }

  clear() {
    for (const entry of this.entries.values()) this.deleteFile(entry);
    this.entries.clear();
  }

  private async download(url: string, key: string): Promise<ImageLookup> {
    try {
      await this.ready;
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) return { kind: 'error' };
      const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      const ext = EXTENSIONS[contentType];
      if (!ext) return { kind: 'error' };
      if (Number(res.headers.get('content-length')) > MAX_IMAGE_BYTES) {
        void res.body?.cancel();
        return { kind: 'tooLarge' };
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > MAX_IMAGE_BYTES) return { kind: 'tooLarge' };

      const name = `${createHash('sha256').update(key).digest('hex').slice(0, 32)}.${ext}`;
      const file = vscode.Uri.joinPath(this.dir, name);
      await vscode.workspace.fs.writeFile(file, bytes);
      return { kind: 'ok', src: file.toString() };
    } catch {
      return { kind: 'error' };
    }
  }

  private evict() {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    // Map은 삽입(최근 사용) 순서 → 오래된 것부터 제거
    while (this.entries.size > MAX_FILES) {
      const [oldestKey, oldest] = this.entries.entries().next().value as [string, Entry];
      this.entries.delete(oldestKey);
      this.deleteFile(oldest);
    }
  }

  private deleteFile(entry: Entry) {
    if (entry.file) void Promise.resolve(vscode.workspace.fs.delete(entry.file, { useTrash: false })).catch(() => undefined);
  }

  private async resetDir() {
    try {
      await vscode.workspace.fs.delete(this.dir, { recursive: true, useTrash: false });
    } catch {
      // 처음엔 없음
    }
    await vscode.workspace.fs.createDirectory(this.dir);
  }
}

function stripQuery(url: string): string {
  const i = url.indexOf('?');
  return i < 0 ? url : url.slice(0, i);
}
