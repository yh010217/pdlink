package com.devpbara.space.controller;

import com.devpbara.space.dto.SpaceRequests.Input;
import com.devpbara.space.dto.SpaceResponses.Detail;
import com.devpbara.space.repository.SpaceRepository;
import com.devpbara.space.service.SpaceService;
import com.devpbara.spec.domain.SpecId;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class SpaceController {

    private final SpaceService spaces;

    @GetMapping("/api/spaces")
    public List<SpaceRepository.Summary> list() {
        return spaces.list();
    }

    @GetMapping("/api/spaces/{id}")
    public Detail detail(@PathVariable String id) {
        return Detail.from(spaces.find(id));
    }

    @PostMapping("/api/spaces")
    public Detail create(@Valid @RequestBody Input input) {
        return Detail.from(spaces.create(input.title(), input.body(), input.specRoles()));
    }

    @PutMapping("/api/spaces/{id}")
    public Detail update(@PathVariable String id, @Valid @RequestBody Input input) {
        return Detail.from(spaces.update(input.forUpdate(id), input.specRoles()));
    }

    @GetMapping("/api/specs/{specId}/spaces")
    public List<SpaceRepository.Backlink> backlinks(@PathVariable String specId) {
        return spaces.backlinks(SpecId.parse(specId));
    }
}
