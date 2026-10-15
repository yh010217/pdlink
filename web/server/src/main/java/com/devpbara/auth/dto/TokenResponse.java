package com.devpbara.auth.dto;

import com.devpbara.auth.service.IssuedTokens;

/**
 * 로그인 응답. refresh token 도입 시 필드만 추가한다 (C-09).
 *
 * @param expiresIn access token 유효 시간(초)
 */
public record TokenResponse(String accessToken, String tokenType, long expiresIn) {

    public static TokenResponse from(IssuedTokens tokens) {
        return new TokenResponse(tokens.accessToken(), "Bearer", tokens.accessTokenTtl().toSeconds());
    }
}
