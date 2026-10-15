package com.devpbara.gitlab.repository;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "spec_links")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SpecLinkJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long projectId;
    private long specId;
    private String filePath;
    private int lineNumber;
    private String commitSha;
    private String lineText;
    private LocalDateTime scannedAt;

    public SpecLinkJpaEntity(Long projectId, long specId, String filePath, int lineNumber, String commitSha,
                             String lineText, LocalDateTime scannedAt) {
        this.projectId = projectId;
        this.specId = specId;
        this.filePath = filePath;
        this.lineNumber = lineNumber;
        this.commitSha = commitSha;
        this.lineText = lineText;
        this.scannedAt = scannedAt;
    }
}
