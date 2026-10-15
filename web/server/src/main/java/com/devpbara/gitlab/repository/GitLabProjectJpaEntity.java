package com.devpbara.gitlab.repository;

import com.devpbara.gitlab.domain.ScanStatus;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "gitlab_projects")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GitLabProjectJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private long gitlabProjectId;
    private String pathWithNamespace;
    private String webUrl;
    private String branch;
    private String lastScannedSha;
    private LocalDateTime lastScannedAt;

    @Enumerated(EnumType.STRING)
    private ScanStatus scanStatus;

    private String scanMessage;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public GitLabProjectJpaEntity(long gitlabProjectId, String pathWithNamespace, String webUrl, String branch,
                                  String lastScannedSha, LocalDateTime lastScannedAt, ScanStatus scanStatus,
                                  String scanMessage, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.gitlabProjectId = gitlabProjectId;
        this.pathWithNamespace = pathWithNamespace;
        this.webUrl = webUrl;
        this.branch = branch;
        this.lastScannedSha = lastScannedSha;
        this.lastScannedAt = lastScannedAt;
        this.scanStatus = scanStatus;
        this.scanMessage = scanMessage;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public void update(String pathWithNamespace, String webUrl, String branch, String lastScannedSha,
                       LocalDateTime lastScannedAt, ScanStatus scanStatus, String scanMessage,
                       LocalDateTime updatedAt) {
        this.pathWithNamespace = pathWithNamespace;
        this.webUrl = webUrl;
        this.branch = branch;
        this.lastScannedSha = lastScannedSha;
        this.lastScannedAt = lastScannedAt;
        this.scanStatus = scanStatus;
        this.scanMessage = scanMessage;
        this.updatedAt = updatedAt;
    }
}
