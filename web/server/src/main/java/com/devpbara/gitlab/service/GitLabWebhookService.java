package com.devpbara.gitlab.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.dto.PushEvent;
import com.devpbara.infrastructure.gitlab.GitLabProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** GitLab Push Webhook 처리 (T3-03). 검증·분류만 하고 스캔은 대기열로. */
@Service
@RequiredArgsConstructor
public class GitLabWebhookService {

    private static final Logger log = LoggerFactory.getLogger(GitLabWebhookService.class);
    private static final String PUSH_HOOK = "Push Hook";

    private final GitLabProperties properties;
    private final GitLabProjectService projectService;
    private final GitLabScanQueue scanQueue;

    public enum Result { QUEUED, IGNORED }

    public Result handle(String token, String eventType, PushEvent event) {
        verifyToken(token);
        if (!PUSH_HOOK.equals(eventType) || event == null || event.project() == null || event.ref() == null) {
            return Result.IGNORED;
        }
        if (GitLabProject.isZeroSha(event.after())) {
            return Result.IGNORED; // 브랜치 삭제
        }
        GitLabProject project = projectService.ensureRegistered(event.project().id(),
                event.project().pathWithNamespace(), event.project().webUrl());
        if (!project.isTargetRef(event.ref())) {
            return Result.IGNORED;
        }
        log.info("[gitlab] Push {} {} → 스캔 예약", project.getPathWithNamespace(), shortSha(event.after()));
        scanQueue.enqueuePush(project.getId(), event.after());
        return Result.QUEUED;
    }

    /** X-Gitlab-Token == GITLAB_WEBHOOK_SECRET (상수 시간 비교). 시크릿 미설정이면 모두 거부 */
    private void verifyToken(String token) {
        String secret = properties.webhookSecret();
        if (secret == null || secret.isBlank() || token == null
                || !MessageDigest.isEqual(secret.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "Webhook 토큰이 올바르지 않습니다.");
        }
    }

    private static String shortSha(String sha) {
        return sha.length() > 8 ? sha.substring(0, 8) : sha;
    }
}
