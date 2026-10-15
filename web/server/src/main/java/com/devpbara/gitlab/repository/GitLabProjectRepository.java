package com.devpbara.gitlab.repository;

import com.devpbara.gitlab.domain.GitLabProject;
import java.util.List;
import java.util.Optional;

public interface GitLabProjectRepository {

    Optional<GitLabProject> findById(Long id);

    Optional<GitLabProject> findByGitlabProjectId(long gitlabProjectId);

    /** 경로 순 */
    List<GitLabProject> findAll();

    /** 신규(id null)면 생성 후 id가 채워진 객체를 반환한다. */
    GitLabProject save(GitLabProject project);
}
