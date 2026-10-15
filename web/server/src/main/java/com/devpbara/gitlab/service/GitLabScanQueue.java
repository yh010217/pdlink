package com.devpbara.gitlab.service;

import jakarta.annotation.PreDestroy;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * 스캔 작업 대기열 — **스레드 1개**에서 순서대로 실행 (같은 프로젝트 스캔이 겹치지 않게).
 * Webhook은 등록만 하고 바로 응답한다 (GitLab Webhook 타임아웃 10초).
 */
@Component
public class GitLabScanQueue {

    private static final Logger log = LoggerFactory.getLogger(GitLabScanQueue.class);

    private final GitLabScanService scanService;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread thread = new Thread(r, "gitlab-scan");
        thread.setDaemon(true);
        return thread;
    });

    public GitLabScanQueue(GitLabScanService scanService) {
        this.scanService = scanService;
    }

    public void enqueueFull(Long projectId) {
        submit(() -> scanService.scanFull(projectId, null));
    }

    public void enqueuePush(Long projectId, String afterSha) {
        submit(() -> scanService.scanPush(projectId, afterSha));
    }

    private void submit(Runnable task) {
        executor.submit(() -> {
            try {
                task.run();
            } catch (RuntimeException e) {
                log.error("[gitlab] 스캔 작업 오류", e);
            }
        });
    }

    @PreDestroy
    void shutdown() {
        executor.shutdownNow();
    }
}
