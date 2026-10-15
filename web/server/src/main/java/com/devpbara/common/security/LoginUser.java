package com.devpbara.common.security;

import org.springframework.security.oauth2.jwt.Jwt;

/**
 * 현재 로그인한 회원 (access token 클레임에서 꺼냄).
 * 컨트롤러에서 {@code @AuthenticationPrincipal Jwt jwt} → {@code LoginUser.from(jwt)}.
 */
public record LoginUser(Long id, String loginId, String role) {

    public static final String CLAIM_LOGIN_ID = "loginId";
    public static final String CLAIM_ROLE = "role";

    public static LoginUser from(Jwt jwt) {
        return new LoginUser(Long.valueOf(jwt.getSubject()),
                jwt.getClaimAsString(CLAIM_LOGIN_ID),
                jwt.getClaimAsString(CLAIM_ROLE));
    }
}
