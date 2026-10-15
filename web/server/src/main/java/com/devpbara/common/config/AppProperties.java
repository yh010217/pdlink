package com.devpbara.common.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 애플리케이션 공통 설정 ({@code devpbara.*}).
 *
 * @param publicBaseUrl 외부에 노출하는 절대 URL(viewerUrl 등)의 베이스. 끝의 '/'는 제거해 보관한다.
 */
@Validated
@ConfigurationProperties("devpbara")
public record AppProperties(@NotBlank String publicBaseUrl) {

    public AppProperties {
        if (publicBaseUrl != null && publicBaseUrl.endsWith("/")) {
            publicBaseUrl = publicBaseUrl.substring(0, publicBaseUrl.length() - 1);
        }
    }
}
