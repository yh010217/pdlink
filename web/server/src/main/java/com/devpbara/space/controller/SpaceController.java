package com.devpbara.space.controller;

import com.devpbara.common.error.BusinessException;
import com.devpbara.space.domain.Space;
import com.devpbara.space.repository.SpaceRepository;
import com.devpbara.space.service.SpaceService;
import com.devpbara.spec.domain.SpecId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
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

    public record RoleInput(@NotBlank @Size(max = 24) String specId, @NotNull Space.Role role) {
        Space.SpecRole toDomain() {
            return new Space.SpecRole(SpecId.parse(specId), role);
        }
    }

    public record Input(@NotBlank @Size(max = 200) String title, @NotNull @Size(max = 50_000) String body,
                        @Positive Integer revision, @NotNull @Size(max = 100) List<@NotNull @Valid RoleInput> roles) {
        List<Space.SpecRole> specRoles() {
            return roles.stream().map(RoleInput::toDomain).toList();
        }
    }

    public record Detail(String id, String title, String body, int revision, List<RoleInput> roles) {
        static Detail from(SpaceService.Detail detail) {
            Space space = detail.space();
            return new Detail(space.id(), space.title(), space.body(), space.revision(), detail.roles().stream()
                    .map(role -> new RoleInput(role.specId().toString(), role.role())).toList());
        }
    }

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
        if (input.revision() == null) {
            throw BusinessException.invalidInput("수정할 Space의 revision이 필요합니다.");
        }
        return Detail.from(spaces.update(new Space(id, input.title(), input.body(), input.revision()), input.specRoles()));
    }

    @GetMapping("/api/specs/{specId}/spaces")
    public List<SpaceRepository.Backlink> backlinks(@PathVariable String specId) {
        return spaces.backlinks(SpecId.parse(specId));
    }
}
