import { AuthStore } from './auth';
import { serverUrl } from './config';

/** GET /api/specs/{specId} 계약 응답 (tasks/step1/00-overview.md, C-04). */
export interface SpecDetail {
  specId: string;
  name: string;
  description: string | null;
  document: {
    docId: string;
    title: string;
    pageNumber: number;
    totalPages: number;
    /** 서명된 URL — 헤더 없이 접근 가능, 1~2시간 후 만료 */
    pageImageUrl: string | null;
  };
  position: { x1: number; y1: number; x2: number; y2: number };
  viewerUrl: string;
  deleted: boolean;
}

export type SpecLookup =
  | { kind: 'found'; spec: SpecDetail }
  | { kind: 'notFound' }
  | { kind: 'unauthorized' }
  | { kind: 'error'; message: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 10_000;

/** DEV-P-BARA 서버 API. 모든 API는 Bearer 토큰 필요 (C-22). 401이면 저장된 토큰을 지운다. */
export class DevpbaraApi {
  constructor(private readonly auth: AuthStore) {}

  async login(loginId: string, password: string): Promise<void> {
    const body = await this.request<{ accessToken: string; expiresIn: number }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId, password }),
    });
    await this.auth.save(body.accessToken, body.expiresIn);
  }

  async me(): Promise<{ loginId: string; displayName: string }> {
    return this.request('/api/auth/me', {}, true);
  }

  async lookupSpec(specId: string): Promise<SpecLookup> {
    try {
      const spec = await this.request<SpecDetail>(`/api/specs/${encodeURIComponent(specId)}`, {}, true);
      return { kind: 'found', spec };
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 401) return { kind: 'unauthorized' };
        if (e.status === 404 || e.status === 400) return { kind: 'notFound' };
      }
      return { kind: 'error', message: errorMessage(e) };
    }
  }

  private async request<T>(path: string, init: RequestInit, withAuth = false): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json', ...(init.headers as Record<string, string>) };
    if (withAuth) {
      const token = await this.auth.getToken();
      if (!token) throw new ApiError(401, '로그인이 필요합니다.');
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    let res: Response;
    try {
      res = await fetch(`${serverUrl()}${path}`, { ...init, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (e) {
      throw new Error(`서버에 연결할 수 없습니다 (${serverUrl()}): ${errorMessage(e)}`);
    }

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
      if (res.status === 401 && withAuth) await this.auth.clear();
      throw new ApiError(res.status, body?.error?.message ?? `요청 실패 (${res.status})`, body?.error?.code);
    }
    return (await res.json()) as T;
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
