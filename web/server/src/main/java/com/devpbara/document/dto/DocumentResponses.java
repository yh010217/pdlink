package com.devpbara.document.dto;

import com.devpbara.document.domain.DocumentProcessingStatus;
import java.time.LocalDateTime;
import java.util.List;

/** 문서 API 응답 DTO. 이미지 URL은 서명된 절대 URL (FileUrlSigner). */
public final class DocumentResponses {

    private DocumentResponses() {
    }

    /** 문서 목록 항목. */
    public record Summary(
            String docId,
            String title,
            int totalPages,
            int specCount,
            String thumbnailUrl,
            LocalDateTime updatedAt,
            DocumentProcessingStatus processingStatus) {
    }

    /** 문서 상세 (페이지 포함). */
    public record Detail(
            String docId,
            String title,
            int totalPages,
            List<Page> pages,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            DocumentProcessingStatus processingStatus,
            String processingError) {
    }

    public record UploadReceipt(String docId, DocumentProcessingStatus processingStatus) {
    }

    public record Page(int pageNumber, String imageUrl, int width, int height) {
    }
}
