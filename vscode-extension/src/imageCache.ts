const TTL_MS = 5 * 60_000;
const ERROR_TTL_MS = 30_000;
const TIMEOUT_MS = 5_000;
const MAX_ENTRIES = 30;
/** 이보다 큰 이미지는 data URI로 넣지 않는다 (호버가 무거워짐) → 링크로 대체 */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type ImageLookup =
  | { kind: 'ok'; dataUri: string }
  | { kind: 'tooLarge' }
  | { kind: 'error' };

interface Entry {
  promise: Promise<ImageLookup>;
  expiresAt: number;
}

/**
 * 호버용 페이지 이미지 캐시 (T2-04, J-2-13).
 * VS Code 호버는 CSP로 `http:` 이미지를 막으므로, 확장(Node)에서 서명 URL을 직접 받아 `data:` URI로 넣는다.
 * 서명 URL은 같은 시간 구간엔 같으므로 URL을 키로 쓴다. 만료(최소 1시간)보다 짧게 유지.
 */
export class PageImageCache {
  private readonly entries = new Map<string, Entry>();

  get(url: string): Promise<ImageLookup> {
    const now = Date.now();
    const cached = this.entries.get(url);
    if (cached && cached.expiresAt > now) return cached.promise;

    const promise = fetchAsDataUri(url);
    const entry: Entry = { promise, expiresAt: now + TTL_MS };
    this.entries.set(url, entry);
    this.evict(now);
    void promise.then((result) => {
      // 일시적 실패는 짧게만 캐시
      if (result.kind === 'error') entry.expiresAt = Date.now() + ERROR_TTL_MS;
    });
    return promise;
  }

  clear() {
    this.entries.clear();
  }

  private evict(now: number) {
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    // Map은 삽입 순서 → 오래된 것부터 제거
    while (this.entries.size > MAX_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }
}

async function fetchAsDataUri(url: string): Promise<ImageLookup> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return { kind: 'error' };
    const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim();
    if (!contentType.startsWith('image/')) return { kind: 'error' };
    const length = Number(res.headers.get('content-length'));
    if (length > MAX_IMAGE_BYTES) {
      void res.body?.cancel();
      return { kind: 'tooLarge' };
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_IMAGE_BYTES) return { kind: 'tooLarge' };
    return { kind: 'ok', dataUri: `data:${contentType};base64,${bytes.toString('base64')}` };
  } catch {
    return { kind: 'error' };
  }
}
