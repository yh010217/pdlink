package com.devpbara.document.mapper;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.domain.Page;
import com.devpbara.document.repository.DocumentJpaEntity;
import com.devpbara.document.repository.PageJpaEntity;
import org.springframework.stereotype.Component;

@Component
public class DocumentMapper {

    public Document toDomain(DocumentJpaEntity entity) {
        return Document.restore(
                DocId.of(entity.getId()),
                entity.getTitle(),
                entity.getProjectId(),
                entity.getCreatedBy(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt(),
                entity.getPages().stream().map(this::toDomain).toList());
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
}
