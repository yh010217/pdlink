package com.devpbara.spec.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.mapper.SpecMapper;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class SpecRepositoryImpl implements SpecRepository {

    private final SpecJpaRepository jpaRepository;
    private final SpecMapper mapper;
    private final EntityManager entityManager;
    private final JdbcClient jdbc;

    @Override
    public SpecId nextId() {
        Number next = (Number) entityManager
                .createNativeQuery("SELECT NEXT VALUE FOR spec_seq")
                .getSingleResult();
        return SpecId.of(next.longValue());
    }

    @Override
    public Optional<Spec> findById(SpecId id) {
        return jpaRepository.findById(id.value()).map(mapper::toDomain);
    }

    @Override
    public List<Spec> findActiveByDocument(DocId docId) {
        return jpaRepository.findByDocumentIdAndDeletedAtIsNullOrderByIdAsc(docId.value())
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<Spec> findActiveByPage(DocId docId, int pageNumber) {
        return jpaRepository.findByDocumentIdAndPageNumberAndDeletedAtIsNullOrderByIdAsc(docId.value(), pageNumber)
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<SearchHit> searchActive(String query, int limit) {
        String literal = query.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return jdbc.sql("""
                SELECT s.id, s.name, d.title AS document_title
                FROM specs s JOIN documents d ON d.id = s.document_id
                WHERE s.deleted_at IS NULL AND d.deleted_at IS NULL
                  AND (s.name LIKE :contains ESCAPE '!'
                       OR CONCAT('SPEC-', s.id) LIKE UPPER(:prefix) ESCAPE '!'
                       OR CAST(s.id AS CHAR) LIKE :prefix ESCAPE '!')
                ORDER BY CASE
                    WHEN CONCAT('SPEC-', s.id) = UPPER(:query) OR CAST(s.id AS CHAR) = :query THEN 0
                    WHEN s.name LIKE :prefix ESCAPE '!' THEN 1
                    ELSE 2 END, s.id DESC
                LIMIT :limit
                """)
                .param("query", query)
                .param("prefix", literal + "%")
                .param("contains", "%" + literal + "%")
                .param("limit", limit)
                .query((rs, rowNum) -> new SearchHit(
                        SpecId.of(rs.getLong("id")), rs.getString("name"), rs.getString("document_title")))
                .list();
    }

    @Override
    @Transactional
    public Spec save(Spec spec) {
        SpecJpaEntity entity = jpaRepository.findById(spec.getId().value())
                .map(existing -> applyChanges(existing, spec))
                .orElseGet(() -> jpaRepository.save(mapper.toNewEntity(spec)));
        return mapper.toDomain(entity);
    }

    /** 관리 중인 엔티티에 변경을 반영한다 (트랜잭션 커밋 시 UPDATE). */
    private SpecJpaEntity applyChanges(SpecJpaEntity entity, Spec spec) {
        SpecPosition p = spec.getPosition();
        entity.update(spec.getName(), spec.getDescription(), p.x1(), p.y1(), p.x2(), p.y2(),
                spec.getUpdatedAt(), spec.getDeletedAt());
        return entity;
    }
}
