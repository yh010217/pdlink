package com.devpbara.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** 인증 API 요청 DTO. 세부 형식 검증은 도메인/Service에서 한다. */
public final class AuthRequests {

    private AuthRequests() {
    }

    public record SignUp(@NotBlank String loginId, @NotBlank String password, @NotBlank String displayName) {
    }

    public record Login(@NotBlank String loginId, @NotBlank String password) {
    }
}
