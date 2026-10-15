import { apiJson, apiRequest, saveAccessToken } from '@/shared/api';

export interface User {
  id: number;
  loginId: string;
  displayName: string;
  role: 'ADMIN' | 'MEMBER';
  status: 'PENDING' | 'APPROVED';
  createdAt: string;
}

interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

/** 로그인 성공 시 토큰을 저장한다. */
export async function login(loginId: string, password: string): Promise<void> {
  const token = await apiJson<TokenResponse>('POST', '/auth/login', { loginId, password });
  saveAccessToken(token.accessToken, token.expiresIn);
}

export function signUp(loginId: string, password: string, displayName: string): Promise<User> {
  return apiJson<User>('POST', '/auth/signup', { loginId, password, displayName });
}

export function fetchMe(): Promise<User> {
  return apiRequest<User>('/auth/me');
}
