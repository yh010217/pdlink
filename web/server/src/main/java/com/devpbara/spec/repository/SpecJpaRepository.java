package com.devpbara.spec.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpecJpaRepository extends JpaRepository<SpecJpaEntity, Long> {

    List<SpecJpaEntity> findByDocumentIdAndDeletedAtIsNullOrderByIdAsc(Long documentId);

    List<SpecJpaEntity> findByDocumentIdAndPageNumberAndDeletedAtIsNullOrderByIdAsc(Long documentId, int pageNumber);
}
