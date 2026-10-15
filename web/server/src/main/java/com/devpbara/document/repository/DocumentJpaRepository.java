package com.devpbara.document.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentJpaRepository extends JpaRepository<DocumentJpaEntity, Long> {

    @EntityGraph(attributePaths = "pages")
    Optional<DocumentJpaEntity> findWithPagesById(Long id);
}
