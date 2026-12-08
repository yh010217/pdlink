package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.DocumentProcessingStatus;
import java.time.LocalDateTime;

/**
 * 문서 목록용 조회 모델 (API 응답과 분리). 핀 개수 집계를 포함한다.
 *
 * @param thumbnailKey 1페이지 이미지 key. 페이지가 없으면 null
 */
public record DocumentSummary(
        DocId docId,
        String title,
        int totalPages,
        int specCount,
        String thumbnailKey,
        LocalDateTime updatedAt,
        DocumentProcessingStatus processingStatus) {
}
