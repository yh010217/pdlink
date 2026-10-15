/**
 * access token 보관 (localStorage). 만료 시각을 같이 저장해 만료된 토큰은 없는 것으로 본다.
 * refresh token 도입 시(C-09) 이 모듈에 함께 보관한다.
 */

const STORAGE_KEY = 'devpbara.auth';

interface StoredToken {
  accessToken: string;
  /** epoch ms */
  expiresAt: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();

function read(): StoredToken | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredToken;
    return parsed.expiresAt > Date.now() ? parsed : null;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return read()?.accessToken ?? null;
}

export function saveAccessToken(accessToken: string, expiresInSeconds: number) {
  const value: StoredToken = { accessToken, expiresAt: Date.now() + expiresInSeconds * 1000 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  listeners.forEach((listener) => listener());
}

export function clearAccessToken() {
  if (localStorage.getItem(STORAGE_KEY) === null) return;
  localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

/** 토큰 변경 구독 (로그인/로그아웃/401). 다른 탭의 변경도 받는다. */
export function subscribeAccessToken(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
