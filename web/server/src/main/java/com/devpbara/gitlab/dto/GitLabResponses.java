package com.devpbara.gitlab.dto;

import java.time.LocalDateTime;

/** Step 3 API 응답 DTO. */
public final class GitLabResponses {

    private GitLabResponses() {
    }

    /** 연결된 코드 한 곳. url = GitLab 파일·줄 (커밋 고정) */
    public record Link(
            String projectPath,
            String filePath,
            int lineNumber,
            String commitSha,
            String lineText,
            String url,
            LocalDateTime scannedAt) {
    }

    /** 관리자용 프로젝트 상태 */
    public record Project(
            Long id,
            long gitlabProjectId,
            String path,
            String webUrl,
            String branch,
            String scanStatus,
            String scanMessage,
            String lastScannedSha,
            LocalDateTime lastScannedAt,
            long linkCount) {
    }
}
