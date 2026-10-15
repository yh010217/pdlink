package com.devpbara.gitlab.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * @param path   GitLab 프로젝트 경로(`group/project`) 또는 숫자 id
 * @param branch 스캔 대상 브랜치. 비우면 기본 브랜치(GITLAB_DEFAULT_BRANCH)
 */
public record RegisterProjectRequest(@NotBlank String path, String branch) {
}
