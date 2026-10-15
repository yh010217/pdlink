package com.devpbara.common.security;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 인증 설정 ({@code devpbara.auth.*}).
 *
 * @param jwtSecret         access token 서명 키(HS256). 32바이트 이상. 운영에서는 반드시 환경변수로 교체
 * @param accessTokenTtl    access token 유효 기간
 * @param approvalRequired  true면 관리자 승인 전 회원은 로그인 불가. 현재 false (C-21)
 */
@Validated
@ConfigurationProperties("devpbara.auth")
public record AuthProperties(
        @NotNull @Size(min = 32, message = "32자 이상이어야 합니다.") String jwtSecret,
        @NotNull Duration accessTokenTtl,
        boolean approvalRequired) {
}
