package com.devpbara.gitlab.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GitLabProjectJpaRepository extends JpaRepository<GitLabProjectJpaEntity, Long> {

    Optional<GitLabProjectJpaEntity> findByGitlabProjectId(long gitlabProjectId);

    List<GitLabProjectJpaEntity> findAllByOrderByPathWithNamespaceAsc();
}
