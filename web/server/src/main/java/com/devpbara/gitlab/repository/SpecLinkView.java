package com.devpbara.gitlab.repository;

import java.time.LocalDateTime;

/** 스펙별 연결된 코드 조회 모델 (프로젝트 정보 포함, API 응답과 분리). */
public record SpecLinkView(
        String projectPath,
        String projectWebUrl,
        String filePath,
        int lineNumber,
        String commitSha,
        String lineText,
        LocalDateTime scannedAt) {
}
