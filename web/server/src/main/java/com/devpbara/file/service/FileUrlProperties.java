package com.devpbara.file.service;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 서명된 파일 URL 설정 ({@code devpbara.files.*}).
 *
 * @param urlSecret   URL 서명 키(HMAC-SHA256). 32자 이상. 운영에서는 반드시 환경변수로 교체
 * @param urlTtl      URL 유효 기간. 만료 시각은 이 단위로 올림해서 같은 구간에는 같은 URL이 나온다(브라우저 캐시용)
 */
@Validated
@ConfigurationProperties("devpbara.files")
public record FileUrlProperties(
        @NotNull @Size(min = 32, message = "32자 이상이어야 합니다.") String urlSecret,
        @NotNull Duration urlTtl) {
}
