package com.devpbara.auth.service;

import com.devpbara.user.domain.User;

/**
 * 로그인 성공 시 토큰 발급. JWT 등 구현 기술을 Service에서 숨긴다.
 * refresh token 도입 시(C-09) 이 인터페이스에 발급 메서드를 추가하거나 {@link IssuedTokens}에 필드를 추가한다.
 */
public interface TokenIssuer {

    IssuedTokens issue(User user);
}
