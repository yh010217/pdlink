package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.mapper.DocumentMapper;
import jakarta.persistence.EntityManager;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class DocumentRepositoryImpl implements DocumentRepository {

    private final DocumentJpaRepository jpaRepository;
    private final DocumentMapper mapper;
    private final EntityManager entityManager;

    @Override
    public DocId nextId() {
        Number next = (Number) entityManager
                .createNativeQuery("SELECT NEXT VALUE FOR document_seq")
                .getSingleResult();
        return DocId.of(next.longValue());
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Document> findById(DocId id) {
        return jpaRepository.findWithPagesById(id.value()).map(mapper::toDomain);
    }

    @Override
    public boolean isEmpty() {
        return jpaRepository.count() == 0;
    }

    @Override
    @Transactional
    public Document save(Document document) {
        DocumentJpaEntity entity = jpaRepository.findWithPagesById(document.getId().value())
                .map(existing -> applyChanges(existing, document))
                .orElseGet(() -> jpaRepository.save(mapper.toNewEntity(document)));
        return mapper.toDomain(entity);
    }

    /** 관리 중인 엔티티에 변경을 반영한다. 페이지는 추가만 가능하므로(C-10) 늘어난 페이지만 붙인다. */
    private DocumentJpaEntity applyChanges(DocumentJpaEntity entity, Document document) {
        entity.update(document.getTitle(), document.getProjectId(), document.getUpdatedAt(), document.getDeletedAt());
        document.getPages().stream()
                .skip(entity.getPages().size())
                .map(mapper::toPageEntity)
                .forEach(entity::addPage);
        return entity;
    }
}
