package com.devpbara.gitlab.mapper;

import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.dto.GitLabResponses;
import com.devpbara.gitlab.repository.GitLabProjectJpaEntity;
import com.devpbara.gitlab.repository.SpecLinkView;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class GitLabMapper {

    // ---- Entity ↔ Domain ----

    public GitLabProject toDomain(GitLabProjectJpaEntity e) {
        return GitLabProject.restore(e.getId(), e.getGitlabProjectId(), e.getPathWithNamespace(), e.getWebUrl(),
                e.getBranch(), e.getLastScannedSha(), e.getLastScannedAt(), e.getScanStatus(), e.getScanMessage(),
                e.getCreatedAt(), e.getUpdatedAt());
    }

    public GitLabProjectJpaEntity toNewEntity(GitLabProject p) {
        return new GitLabProjectJpaEntity(p.getGitlabProjectId(), p.getPathWithNamespace(), p.getWebUrl(),
                p.getBranch(), p.getLastScannedSha(), p.getLastScannedAt(), p.getScanStatus(), p.getScanMessage(),
                p.getCreatedAt(), p.getUpdatedAt());
    }

    // ---- → Response ----

    public GitLabResponses.Project toResponse(GitLabProject p, long linkCount) {
        return new GitLabResponses.Project(p.getId(), p.getGitlabProjectId(), p.getPathWithNamespace(),
                p.getWebUrl(), p.getBranch(), p.getScanStatus().name(), p.getScanMessage(), p.getLastScannedSha(),
                p.getLastScannedAt(), linkCount);
    }

    public GitLabResponses.Link toResponse(SpecLinkView v) {
        return new GitLabResponses.Link(v.projectPath(), v.filePath(), v.lineNumber(), v.commitSha(), v.lineText(),
                lineUrl(v), v.scannedAt());
    }

    /** `{project web_url}/-/blob/{sha}/{path}#L{line}` — 커밋 고정 링크 */
    private static String lineUrl(SpecLinkView v) {
        String encodedPath = Arrays.stream(v.filePath().split("/"))
                .map(segment -> URLEncoder.encode(segment, StandardCharsets.UTF_8).replace("+", "%20"))
                .collect(Collectors.joining("/"));
        return v.projectWebUrl() + "/-/blob/" + v.commitSha() + "/" + encodedPath + "#L" + v.lineNumber();
    }
}
