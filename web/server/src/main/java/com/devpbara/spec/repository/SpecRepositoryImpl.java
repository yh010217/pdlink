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
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class SpecRepositoryImpl implements SpecRepository {

    private final SpecJpaRepository jpaRepository;
    private final SpecMapper mapper;
    private final EntityManager entityManager;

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
