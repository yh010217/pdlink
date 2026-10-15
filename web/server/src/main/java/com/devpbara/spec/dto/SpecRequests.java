package com.devpbara.spec.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** 핀 API 요청 DTO. 좌표 범위·정규화 검증은 도메인(SpecPosition)에서 한다. */
public final class SpecRequests {

    private SpecRequests() {
    }

    /** 드래그 시작/끝 좌표를 그대로 보내도 된다 (서버가 좌상단/우하단으로 정렬). */
    public record Position(@NotNull Double x1, @NotNull Double y1, @NotNull Double x2, @NotNull Double y2) {
    }

    public record Create(
            @NotNull Integer pageNumber,
            @NotBlank String name,
            String description,
            @NotNull @Valid Position position) {
    }

    /** 보낸 필드만 수정. description을 지우려면 빈 문자열("")을 보낸다. */
    public record Update(String name, String description, @Valid Position position) {
    }
}
