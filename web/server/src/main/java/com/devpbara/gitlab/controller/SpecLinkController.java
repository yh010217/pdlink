package com.devpbara.gitlab.controller;

import com.devpbara.gitlab.dto.GitLabResponses;
import com.devpbara.gitlab.mapper.GitLabMapper;
import com.devpbara.gitlab.service.SpecLinkService;
import com.devpbara.spec.domain.SpecId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** 스펙에 연결된 코드 (T3-04). */
@RestController
@RequiredArgsConstructor
public class SpecLinkController {

    private final SpecLinkService linkService;
    private final GitLabMapper mapper;

    @GetMapping("/api/specs/{specId}/links")
    public List<GitLabResponses.Link> links(@PathVariable String specId) {
        return linkService.findLinks(SpecId.parse(specId)).stream().map(mapper::toResponse).toList();
    }
}
