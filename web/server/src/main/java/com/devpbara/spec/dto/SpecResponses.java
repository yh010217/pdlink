package com.devpbara.spec.dto;

import java.time.LocalDateTime;

/** 핀 API 응답 DTO. */
public final class SpecResponses {

    private SpecResponses() {
    }

    public record Position(double x1, double y1, double x2, double y2) {
    }

    public record SearchItem(String specId, String name, String documentTitle) {
    }

    /**
     * {@code GET /api/specs/{specId}} 응답 — Step 2/3 공용 계약 (C-04, tasks/step1/00-overview.md).
     *
     * @param deleted 핀 또는 문서가 삭제됨 (C-11: 삭제돼도 정보는 응답)
     */
    public record Detail(
            String specId,
            String name,
            String description,
            DocumentRef document,
            Position position,
            String viewerUrl,
            boolean deleted) {
    }

    public record DocumentRef(
            String docId,
            String title,
            int pageNumber,
            int totalPages,
            String pageImageUrl) {
    }

    /** 문서 내 핀 목록 항목 (뷰어 오버레이·사이드 목록용). */
    public record Item(
            String specId,
            int pageNumber,
            String name,
            String description,
            Position position,
            String viewerUrl,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
    }
}
