package com.devpbara.document.domain;

import com.devpbara.common.error.BusinessException;
import java.time.LocalDateTime;
import java.util.Objects;

/**
 * 문서의 한 페이지 (이미지 1장). 교체 불가 (C-10) → 불변.
 *
 * @param imageKey FileStorage key. URL은 응답 시 조립한다.
 * @param width    원본 이미지 픽셀 너비
 * @param height   원본 이미지 픽셀 높이
 */
public record Page(int pageNumber, String imageKey, int width, int height, LocalDateTime createdAt) {

    public Page {
        if (pageNumber < 1) {
            throw BusinessException.invalidInput("페이지 번호는 1 이상이어야 합니다: " + pageNumber);
        }
        if (imageKey == null || imageKey.isBlank()) {
            throw BusinessException.invalidInput("페이지 이미지 key가 비어 있습니다.");
        }
        if (width <= 0 || height <= 0) {
            throw BusinessException.invalidInput("페이지 크기가 올바르지 않습니다: " + width + "x" + height);
        }
        Objects.requireNonNull(createdAt, "createdAt");
    }
}
