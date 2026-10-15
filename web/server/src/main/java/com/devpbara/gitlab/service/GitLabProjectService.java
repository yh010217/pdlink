package com.devpbara.gitlab.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.repository.GitLabProjectRepository;
import com.devpbara.gitlab.repository.SpecLinkRepository;
import com.devpbara.infrastructure.gitlab.GitLabClient;
import com.devpbara.infrastructure.gitlab.GitLabClient.GitLabProjectInfo;
import com.devpbara.infrastructure.gitlab.GitLabException;
import com.devpbara.infrastructure.gitlab.GitLabProperties;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** 스캔 대상 프로젝트 등록·조회·재스캔 (T3-05) + Webhook으로 온 프로젝트 자동 등록 (T3-03). */
@Service
@RequiredArgsConstructor
public class GitLabProjectService {

    private final GitLabClient gitLabClient;
    private final GitLabProperties properties;
    private final GitLabProjectRepository projectRepository;
    private final SpecLinkRepository linkRepository;
    private final GitLabScanQueue scanQueue;
    private final Clock clock;

    public record ProjectWithCount(GitLabProject project, long linkCount) {
    }

    public List<ProjectWithCount> list() {
        return projectRepository.findAll().stream()
                .map(p -> new ProjectWithCount(p, linkRepository.countByProject(p.getId())))
                .toList();
    }

    /**
     * 관리자 등록: GitLab에서 프로젝트를 확인하고 저장 → 전체 스캔 예약.
     *
     * @param pathOrId `group/project` 또는 숫자 id
     * @param branch   비우면 설정의 기본 브랜치
     */
    public GitLabProject register(String pathOrId, String branch) {
        requireConfigured();
        GitLabProjectInfo info;
        try {
            info = gitLabClient.getProject(pathOrId.strip());
        } catch (GitLabException e) {
            if (e.notFound()) {
                throw new BusinessException(ErrorCode.GITLAB_PROJECT_NOT_FOUND,
                        "GitLab 프로젝트를 찾을 수 없습니다 (경로 또는 토큰 권한 확인): " + pathOrId);
            }
            throw new BusinessException(ErrorCode.GITLAB_ERROR, e.getMessage());
        }
        String targetBranch = branch == null || branch.isBlank() ? properties.defaultBranch() : branch;
        GitLabProject saved = upsert(info.id(), info.pathWithNamespace(), info.webUrl(), targetBranch);
        scanQueue.enqueueFull(saved.getId());
        return saved;
    }

    public void rescan(Long id) {
        requireConfigured();
        GitLabProject project = projectRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.GITLAB_PROJECT_NOT_FOUND, "등록된 프로젝트가 없습니다: " + id));
        scanQueue.enqueueFull(project.getId());
    }

    /** Webhook으로 처음 본 프로젝트는 기본 브랜치로 자동 등록. 기존 프로젝트는 경로·URL만 갱신 */
    GitLabProject ensureRegistered(long gitlabProjectId, String path, String webUrl) {
        return projectRepository.findByGitlabProjectId(gitlabProjectId)
                .map(existing -> {
                    if (existing.getPathWithNamespace().equals(path) && existing.getWebUrl().equals(webUrl)) {
                        return existing;
                    }
                    existing.update(path, webUrl, existing.getBranch(), LocalDateTime.now(clock));
                    return projectRepository.save(existing);
                })
                .orElseGet(() -> projectRepository.save(GitLabProject.register(gitlabProjectId, path, webUrl,
                        properties.defaultBranch(), LocalDateTime.now(clock))));
    }

    private GitLabProject upsert(long gitlabProjectId, String path, String webUrl, String branch) {
        LocalDateTime now = LocalDateTime.now(clock);
        GitLabProject project = projectRepository.findByGitlabProjectId(gitlabProjectId)
                .map(existing -> {
                    existing.update(path, webUrl, branch, now);
                    return existing;
                })
                .orElseGet(() -> GitLabProject.register(gitlabProjectId, path, webUrl, branch, now));
        return projectRepository.save(project);
    }

    private void requireConfigured() {
        if (!gitLabClient.isConfigured()) {
            throw new BusinessException(ErrorCode.GITLAB_NOT_CONFIGURED,
                    "GitLab 연동 설정(GITLAB_URL, GITLAB_TOKEN)이 없습니다.");
        }
    }
}
