package com.devpbara.space.dto;

import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.mapper.SpaceMarkdown;
import com.devpbara.space.service.SpaceService;
import java.util.List;

public final class SpaceResponses {

    private SpaceResponses() {
    }

    public record Role(String specId, Space.Role role) {
    }

    public record Detail(String id, String title, List<SpaceBlock> blocks, String body, int revision, List<Role> roles) {
        public static Detail from(SpaceService.Detail detail) {
            Space space = detail.space();
            return new Detail(space.id(), space.title(), space.blocks(), SpaceMarkdown.export(space.blocks()),
                    space.revision(), detail.roles().stream()
                    .map(role -> new Role(role.specId().toString(), role.role())).toList());
        }
    }
}
