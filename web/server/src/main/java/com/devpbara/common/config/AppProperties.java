package com.devpbara.common.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 애플리케이션 공통 설정 ({@code devpbara.*}).
 *
 * @param publicBaseUrl       외부에 노출하는 절대 URL(viewerUrl 등)의 베이스. 끝의 '/'는 제거해 보관한다.
 * @param timeZone            서비스 기준 시간대. 서버 OS 시간대와 무관하게 이 값으로 시각을 기록한다.
 * @param embedFrameAncestors 이 서비스 화면을 iframe으로 띄울 수 있는 출처 (CSP frame-ancestors 값, T1-11)
 */
@Validated
@ConfigurationProperties("devpbara")
public record AppProperties(
        @NotBlank String publicBaseUrl,
        @NotNull ZoneId timeZone,
        @NotBlank String embedFrameAncestors) {

    public AppProperties {
        if (publicBaseUrl != null && publicBaseUrl.endsWith("/")) {
            publicBaseUrl = publicBaseUrl.substring(0, publicBaseUrl.length() - 1);
        }
    }
}
