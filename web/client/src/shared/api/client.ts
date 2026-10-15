/** BE API 호출 공통 래퍼. 경로는 '/api' 기준 상대 경로로 넘긴다 (예: '/documents'). */

import { clearAccessToken, getAccessToken } from './token';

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

function authHeaders(): Record<string, string> {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** 401이면 토큰을 지운다 → 로그인 화면으로 이동 (app의 RequireAuth가 구독). */
function handleUnauthorized(status: number) {
  if (status === 401) clearAccessToken();
}

function toApiError(status: number, statusText: string, body: unknown): ApiError {
  // 서버 공통 에러 포맷: { error: { code, message } }
  const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
  return new ApiError(
    status,
    error?.message ?? (statusText || '요청에 실패했습니다.'),
    error?.code,
  );
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...authHeaders(), ...init.headers },
  });

  if (!res.ok) {
    handleUnauthorized(res.status);
    const body = await res.json().catch(() => null);
    throw toApiError(res.status, res.statusText, body);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export function apiJson<T>(method: string, path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * multipart 업로드. fetch는 업로드 진행률을 못 주므로 XMLHttpRequest 사용.
 * @param onProgress 0~1
 */
export function apiUpload<T>(
  path: string,
  form: FormData,
  onProgress?: (ratio: number) => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`);
    xhr.setRequestHeader('Accept', 'application/json');
    Object.entries(authHeaders()).forEach(([key, value]) => xhr.setRequestHeader(key, value));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      let body: unknown;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as T);
      } else {
        handleUnauthorized(xhr.status);
        reject(toApiError(xhr.status, xhr.statusText, body));
      }
    };
    xhr.onerror = () => reject(new ApiError(0, '네트워크 오류로 업로드하지 못했습니다.'));
    xhr.send(form);
  });
}

/** 에러를 화면에 보여줄 문장으로. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return '알 수 없는 오류가 발생했습니다.';
}
