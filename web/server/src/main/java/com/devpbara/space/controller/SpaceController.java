package com.devpbara.space.controller;

import com.devpbara.common.security.LoginUser;
import com.devpbara.space.dto.SpaceRequests.Input;
import com.devpbara.space.dto.SpaceRequests.MarkdownInput;
import com.devpbara.space.dto.SpaceResponses.Detail;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.mapper.SpaceMarkdown;
import com.devpbara.space.repository.SpaceRepository;
import com.devpbara.space.service.SpaceService;
import com.devpbara.spec.domain.SpecId;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class SpaceController {

    private final SpaceService spaces;

    @GetMapping("/api/spaces")
    public List<SpaceRepository.Summary> list() {
        return spaces.list();
    }

    @GetMapping("/api/spaces/favorites")
    public List<SpaceRepository.Summary> favorites(@AuthenticationPrincipal Jwt jwt) {
        return spaces.favorites(LoginUser.from(jwt).id());
    }

    @PutMapping("/api/spaces/{id}/favorite")
    public SpaceRepository.Summary addFavorite(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
        return spaces.addFavorite(LoginUser.from(jwt).id(), id);
    }

    @DeleteMapping("/api/spaces/{id}/favorite")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
        spaces.removeFavorite(LoginUser.from(jwt).id(), id);
    }

    @GetMapping("/api/spaces/{id}")
    public Detail detail(@PathVariable String id) {
        return Detail.from(spaces.find(id));
    }

    @PostMapping("/api/spaces")
    public Detail create(@Valid @RequestBody Input input) {
        return Detail.from(spaces.create(input.forCreate(), input.specRoles()));
    }

    @PostMapping("/api/spaces/parse-markdown")
    public List<SpaceBlock> parseMarkdown(@Valid @RequestBody MarkdownInput input) {
        return SpaceMarkdown.parse(input.markdown());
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
