package com.devpbara.infrastructure.gitlab;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * GitLab 연동 설정 ({@code devpbara.gitlab.*}, Step 3). url·token이 비어 있으면 GitLab 기능만 비활성.
 *
 * @param url           GitLab 주소 (예: https://gitlab.company.com)
 * @param token         API 토큰 — read_api 권한 (Project/Group Access Token 권장)
 * @param webhookSecret Webhook "Secret token"과 같은 값. 비어 있으면 Webhook 거부
 * @param defaultBranch Webhook으로 자동 등록되는 프로젝트의 스캔 대상 브랜치
 * @param maxFileBytes  이보다 큰 파일은 스캔하지 않음
 */
@Validated
@ConfigurationProperties("devpbara.gitlab")
public record GitLabProperties(
        String url,
        String token,
        String webhookSecret,
        @NotBlank String defaultBranch,
        @Min(1) int maxFileBytes) {

    public boolean configured() {
        return url != null && !url.isBlank() && token != null && !token.isBlank();
    }

    /** 끝의 '/' 제거한 주소 */
    public String baseUrl() {
        return url == null ? "" : url.strip().replaceAll("/+$", "");
    }
}
