package com.devpbara.gitlab.repository;

import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.mapper.GitLabMapper;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class GitLabProjectRepositoryImpl implements GitLabProjectRepository {

    private final GitLabProjectJpaRepository jpaRepository;
    private final GitLabMapper mapper;

    @Override
    public Optional<GitLabProject> findById(Long id) {
        return jpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<GitLabProject> findByGitlabProjectId(long gitlabProjectId) {
        return jpaRepository.findByGitlabProjectId(gitlabProjectId).map(mapper::toDomain);
    }

    @Override
    public List<GitLabProject> findAll() {
        return jpaRepository.findAllByOrderByPathWithNamespaceAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    @Transactional
    public GitLabProject save(GitLabProject project) {
        if (project.getId() == null) {
            return mapper.toDomain(jpaRepository.save(mapper.toNewEntity(project)));
        }
        GitLabProjectJpaEntity entity = jpaRepository.findById(project.getId())
                .orElseThrow(() -> new IllegalStateException("저장된 프로젝트가 없습니다: " + project.getId()));
        entity.update(project.getPathWithNamespace(), project.getWebUrl(), project.getBranch(),
                project.getLastScannedSha(), project.getLastScannedAt(), project.getScanStatus(),
                project.getScanMessage(), project.getUpdatedAt());
        return mapper.toDomain(entity);
    }
}
