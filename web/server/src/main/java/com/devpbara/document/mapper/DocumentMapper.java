package com.devpbara.document.mapper;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.domain.Page;
import com.devpbara.document.dto.DocumentResponses;
import com.devpbara.document.repository.DocumentJpaEntity;
import com.devpbara.document.repository.DocumentSummary;
import com.devpbara.document.repository.PageJpaEntity;
import com.devpbara.file.service.FileUrlSigner;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DocumentMapper {

    private final FileUrlSigner fileUrlSigner;

    // ---- Entity ↔ Domain ----

    public Document toDomain(DocumentJpaEntity entity) {
        return Document.restore(
                DocId.of(entity.getId()),
                entity.getTitle(),
                entity.getProjectId(),
                entity.getCreatedBy(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt(),
                entity.getPages().stream().map(this::toDomain).toList(),
                entity.getProcessingStatus(), entity.getProcessingError());
    }

    public Page toDomain(PageJpaEntity entity) {
        return new Page(entity.getPageNumber(), entity.getImageKey(),
                entity.getWidth(), entity.getHeight(), entity.getCreatedAt());
    }

    public DocumentJpaEntity toNewEntity(Document document) {
        DocumentJpaEntity entity = new DocumentJpaEntity(
                document.getId().value(),
                document.getTitle(),
                document.getProjectId(),
                document.getCreatedBy(),
                document.getCreatedAt(),
                document.getUpdatedAt(),
                document.getDeletedAt());
        document.getPages().stream().map(this::toPageEntity).forEach(entity::addPage);
        return entity;
    }

    public PageJpaEntity toPageEntity(Page page) {
        return new PageJpaEntity(page.pageNumber(), page.imageKey(), page.width(), page.height(), page.createdAt());
    }

    // ---- Domain → Response ----

    public DocumentResponses.Detail toDetail(Document document) {
        return new DocumentResponses.Detail(
                document.getId().toString(),
                document.getTitle(),
                document.totalPages(),
                document.getPages().stream().map(this::toPageResponse).toList(),
                document.getCreatedAt(),
                document.getUpdatedAt(),
                document.getProcessingStatus(),
                document.getProcessingError());
    }

    public DocumentResponses.Page toPageResponse(Page page) {
        return new DocumentResponses.Page(page.pageNumber(), fileUrlSigner.signedUrl(page.imageKey()),
                page.width(), page.height());
    }

    public DocumentResponses.Summary toSummary(DocumentSummary summary) {
        return new DocumentResponses.Summary(
                summary.docId().toString(),
                summary.title(),
                summary.totalPages(),
                summary.specCount(),
                summary.thumbnailKey() == null ? null : fileUrlSigner.signedUrl(summary.thumbnailKey()),
                summary.updatedAt(),
                summary.processingStatus());
    }
}
