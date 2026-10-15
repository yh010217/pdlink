/** BE API 호출 공통 래퍼. 경로는 '/api' 기준 상대 경로로 넘긴다 (예: '/documents'). */

const API_BASE = '/api';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// TODO(T1-14): 저장된 access token을 'Authorization: Bearer <token>' 헤더로 자동 첨부 (C-09)
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init.headers },
  });

  if (!res.ok) {
    // 서버 공통 에러 포맷: { error: { code, message } }
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error?.message ?? res.statusText, body?.error?.code);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}
