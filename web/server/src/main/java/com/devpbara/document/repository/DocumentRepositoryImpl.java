package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.mapper.DocumentMapper;
import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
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

    /** 목록 + 집계를 한 번에 조회 (N+1 방지). specs 테이블은 집계에만 사용한다. */
    private static final String SUMMARY_SQL = """
            SELECT d.id, d.title, d.updated_at,
                   (SELECT COUNT(*) FROM pages p WHERE p.document_id = d.id) AS total_pages,
                   (SELECT COUNT(*) FROM specs s WHERE s.document_id = d.id AND s.deleted_at IS NULL) AS spec_count,
                   (SELECT p.image_key FROM pages p WHERE p.document_id = d.id AND p.page_number = 1) AS thumbnail_key
            FROM documents d
            WHERE d.deleted_at IS NULL
            ORDER BY d.updated_at DESC, d.id DESC
            """;

    @Override
    @SuppressWarnings("unchecked")
    public List<DocumentSummary> findActiveSummaries() {
        List<Object[]> rows = entityManager.createNativeQuery(SUMMARY_SQL).getResultList();
        return rows.stream()
                .map(row -> new DocumentSummary(
                        DocId.of(((Number) row[0]).longValue()),
                        (String) row[1],
                        ((Number) row[3]).intValue(),
                        ((Number) row[4]).intValue(),
                        (String) row[5],
                        toLocalDateTime(row[2])))
                .toList();
    }

    private static LocalDateTime toLocalDateTime(Object value) {
        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime();
        }
        return (LocalDateTime) value;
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
