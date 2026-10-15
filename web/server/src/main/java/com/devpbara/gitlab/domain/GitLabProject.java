package com.devpbara.gitlab.domain;

import com.devpbara.common.error.BusinessException;
import java.time.LocalDateTime;
import java.util.Objects;

/**
 * 스캔 대상 GitLab 프로젝트 (Step 3). 대상 브랜치와 마지막 스캔 상태를 가진다.
 * 마지막 스캔 커밋이 있으면 다음 Push는 그 커밋부터의 변경분만 스캔(증분)한다.
 */
public class GitLabProject {

    private static final int MESSAGE_MAX = 1000;
    private static final String ZERO_SHA_PREFIX = "0000000000";

    private final Long id;
    private final long gitlabProjectId;
    private String pathWithNamespace;
    private String webUrl;
    private String branch;
    private String lastScannedSha;
    private LocalDateTime lastScannedAt;
    private ScanStatus scanStatus;
    private String scanMessage;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private GitLabProject(Long id, long gitlabProjectId, String pathWithNamespace, String webUrl, String branch,
                          String lastScannedSha, LocalDateTime lastScannedAt, ScanStatus scanStatus,
                          String scanMessage, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.gitlabProjectId = gitlabProjectId;
        this.pathWithNamespace = Objects.requireNonNull(pathWithNamespace, "pathWithNamespace");
        this.webUrl = Objects.requireNonNull(webUrl, "webUrl");
        this.branch = validateBranch(branch);
        this.lastScannedSha = lastScannedSha;
        this.lastScannedAt = lastScannedAt;
        this.scanStatus = Objects.requireNonNull(scanStatus, "scanStatus");
        this.scanMessage = scanMessage;
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
    }

    public static GitLabProject register(long gitlabProjectId, String pathWithNamespace, String webUrl,
                                         String branch, LocalDateTime now) {
        return new GitLabProject(null, gitlabProjectId, pathWithNamespace, webUrl, branch,
                null, null, ScanStatus.NEVER, null, now, now);
    }

    public static GitLabProject restore(Long id, long gitlabProjectId, String pathWithNamespace, String webUrl,
                                        String branch, String lastScannedSha, LocalDateTime lastScannedAt,
                                        ScanStatus scanStatus, String scanMessage,
                                        LocalDateTime createdAt, LocalDateTime updatedAt) {
        return new GitLabProject(Objects.requireNonNull(id, "id"), gitlabProjectId, pathWithNamespace, webUrl,
                branch, lastScannedSha, lastScannedAt, scanStatus, scanMessage, createdAt, updatedAt);
    }

    /** GitLab에서 바뀐 경로·URL 반영, 대상 브랜치 변경 시 다음 스캔은 전체 스캔. */
    public void update(String pathWithNamespace, String webUrl, String branch, LocalDateTime now) {
        this.pathWithNamespace = pathWithNamespace;
        this.webUrl = webUrl;
        String newBranch = validateBranch(branch);
        if (!newBranch.equals(this.branch)) {
            this.branch = newBranch;
            this.lastScannedSha = null;
        }
        this.updatedAt = now;
    }

    /** Push의 ref가 대상 브랜치인지 (`refs/heads/{branch}`) */
    public boolean isTargetRef(String ref) {
        return ("refs/heads/" + branch).equals(ref);
    }

    /** 증분 스캔 가능 여부 — 이전 스캔 커밋이 있어야 비교할 수 있다 */
    public boolean canScanIncrementally() {
        return lastScannedSha != null;
    }

    public void startScan(LocalDateTime now) {
        this.scanStatus = ScanStatus.RUNNING;
        this.scanMessage = null;
        this.updatedAt = now;
    }

    public void finishScan(String commitSha, String message, LocalDateTime now) {
        this.scanStatus = ScanStatus.SUCCEEDED;
        this.lastScannedSha = commitSha;
        this.lastScannedAt = now;
        this.scanMessage = truncate(message);
        this.updatedAt = now;
    }

    public void failScan(String message, LocalDateTime now) {
        this.scanStatus = ScanStatus.FAILED;
        this.scanMessage = truncate(message);
        this.updatedAt = now;
    }

    /** 브랜치 삭제 Push 등 'after'가 0으로 채워진 SHA */
    public static boolean isZeroSha(String sha) {
        return sha == null || sha.startsWith(ZERO_SHA_PREFIX);
    }

    private static String validateBranch(String branch) {
        String trimmed = branch == null ? "" : branch.strip();
        if (trimmed.isEmpty() || trimmed.length() > 200) {
            throw BusinessException.invalidInput("브랜치 이름이 올바르지 않습니다.");
        }
        return trimmed;
    }

    private static String truncate(String message) {
        if (message == null) {
            return null;
        }
        return message.length() > MESSAGE_MAX ? message.substring(0, MESSAGE_MAX) : message;
    }

    public Long getId() {
        return id;
    }

    public long getGitlabProjectId() {
        return gitlabProjectId;
    }

    public String getPathWithNamespace() {
        return pathWithNamespace;
    }

    public String getWebUrl() {
        return webUrl;
    }

    public String getBranch() {
        return branch;
    }

    public String getLastScannedSha() {
        return lastScannedSha;
    }

    public LocalDateTime getLastScannedAt() {
        return lastScannedAt;
    }

    public ScanStatus getScanStatus() {
        return scanStatus;
    }

    public String getScanMessage() {
        return scanMessage;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
