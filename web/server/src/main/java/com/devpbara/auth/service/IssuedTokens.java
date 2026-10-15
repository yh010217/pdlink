package com.devpbara.auth.service;

import java.time.Duration;

/** 발급된 토큰 묶음. 현재 access token만 (refresh token은 추후 필드 추가, C-09). */
public record IssuedTokens(String accessToken, Duration accessTokenTtl) {
}
