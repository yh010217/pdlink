import { DevpbaraApi, SpecLookup } from './api';

const FOUND_TTL_MS = 5 * 60_000;
const ERROR_TTL_MS = 30_000;

interface Entry {
  promise: Promise<SpecLookup>;
  expiresAt: number;
}

/**
 * 스펙 조회 캐시 (T2-03). 같은 ID를 CodeLens·호버가 여러 번 조회해도 서버 요청은 한 번.
 * 진행 중인 요청도 공유한다. 이미지 URL 만료(최소 1시간)보다 짧게 유지.
 */
export class SpecCache {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly api: DevpbaraApi) {}

  get(specId: string): Promise<SpecLookup> {
    const now = Date.now();
    const cached = this.entries.get(specId);
    if (cached && cached.expiresAt > now) return cached.promise;

    const promise = this.api.lookupSpec(specId);
    const entry: Entry = { promise, expiresAt: now + FOUND_TTL_MS };
    this.entries.set(specId, entry);
    void promise.then((result) => {
      // 일시적 실패·로그인 필요는 짧게만 캐시 (로그인 후 바로 다시 조회되게)
      if (result.kind === 'error' || result.kind === 'unauthorized') entry.expiresAt = Date.now() + ERROR_TTL_MS;
    });
    return promise;
  }

  clear() {
    this.entries.clear();
  }
}
