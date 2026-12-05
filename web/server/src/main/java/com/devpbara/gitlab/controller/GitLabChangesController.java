package com.devpbara.gitlab.controller;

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
        return changes.find(target);
    }
}
