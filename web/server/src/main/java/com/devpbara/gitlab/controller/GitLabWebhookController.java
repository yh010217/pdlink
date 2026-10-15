package com.devpbara.gitlab.controller;

import com.devpbara.gitlab.dto.PushEvent;
import com.devpbara.gitlab.service.GitLabWebhookService;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** GitLab Webhook 수신. 로그인 대신 X-Gitlab-Token 검사 (SecurityConfig 공개 경로). */
@RestController
@RequiredArgsConstructor
public class GitLabWebhookController {

    private final GitLabWebhookService webhookService;

    @PostMapping("/api/gitlab/webhook")
    public ResponseEntity<Map<String, String>> receive(
            @RequestHeader(value = "X-Gitlab-Token", required = false) String token,
            @RequestHeader(value = "X-Gitlab-Event", required = false) String eventType,
            @RequestBody(required = false) PushEvent event) {
        GitLabWebhookService.Result result = webhookService.handle(token, eventType, event);
        return ResponseEntity.accepted().body(Map.of("result", result.name()));
    }
}
