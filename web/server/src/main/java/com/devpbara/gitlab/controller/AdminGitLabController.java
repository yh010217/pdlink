package com.devpbara.gitlab.controller;

import com.devpbara.gitlab.dto.GitLabResponses;
import com.devpbara.gitlab.dto.RegisterProjectRequest;
import com.devpbara.gitlab.mapper.GitLabMapper;
import com.devpbara.gitlab.service.GitLabProjectService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** (ADMIN) 스캔 대상 GitLab 프로젝트 관리 (T3-05). 권한은 SecurityConfig(/api/admin/**). */
@RestController
@RequestMapping("/api/admin/gitlab/projects")
@RequiredArgsConstructor
public class AdminGitLabController {

    private final GitLabProjectService projectService;
    private final GitLabMapper mapper;

    @GetMapping
    public List<GitLabResponses.Project> list() {
        return projectService.list().stream().map(p -> mapper.toResponse(p.project(), p.linkCount())).toList();
    }

    /** 등록 + 전체 스캔 예약 (스캔은 백그라운드 — 목록에서 상태 확인) */
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public GitLabResponses.Project register(@Valid @RequestBody RegisterProjectRequest request) {
        return mapper.toResponse(projectService.register(request.path(), request.branch()), 0);
    }

    @PostMapping("/{id}/scan")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void rescan(@PathVariable Long id) {
        projectService.rescan(id);
    }
}
