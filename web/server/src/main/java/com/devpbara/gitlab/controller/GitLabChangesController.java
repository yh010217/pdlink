package com.devpbara.gitlab.controller;

import com.devpbara.common.error.BusinessException;
import com.devpbara.gitlab.domain.ChangeReference;
import com.devpbara.gitlab.service.GitLabChanges;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class GitLabChangesController {

    private final GitLabChanges changes;

    @GetMapping("/api/gitlab/changes")
    public GitLabChanges.Result changes(@RequestParam("target") String target) {
        if (!target.matches(ChangeReference.TARGET_PATTERN)) {
            throw BusinessException.invalidInput("SPEC 또는 Space ID를 입력하세요.");
        }
        return changes.find(target);
    }
}
