import { useSyncExternalStore } from 'react';
import { clearAccessToken, getAccessToken, subscribeAccessToken } from '@/shared/api';

/** 로그인 여부 (토큰 존재). 401·로그아웃·다른 탭 변경에 반응한다. */
export function useIsLoggedIn(): boolean {
  return useSyncExternalStore(subscribeAccessToken, () => getAccessToken() !== null);
}

export function logout() {
  clearAccessToken();
}
