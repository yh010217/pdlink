package com.devpbara.infrastructure.storage;

import jakarta.validation.constraints.NotNull;
import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 파일 저장소 설정 ({@code devpbara.storage.*}).
 *
 * @param root 저장 루트 디렉터리. OS별 경로 차이는 설정값으로 흡수한다 (C-08).
 */
@Validated
@ConfigurationProperties("devpbara.storage")
public record StorageProperties(@NotNull Path root) {
}
