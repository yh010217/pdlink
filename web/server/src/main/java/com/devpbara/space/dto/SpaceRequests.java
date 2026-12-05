package com.devpbara.space.dto;

import com.devpbara.common.error.BusinessException;
import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.mapper.SpaceMarkdown;
import com.devpbara.spec.domain.SpecId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class SpaceRequests {

    private SpaceRequests() {
    }

    public record RoleInput(@NotBlank @Size(max = 24) String specId, @NotNull Space.Role role) {
    }

    public record MarkdownInput(@NotNull @Size(max = SpaceBlock.MAX_TEXT) String markdown) {
    }

    public record Input(@NotBlank @Size(max = 200) String title, @Size(max = SpaceBlock.MAX_TEXT) String body,
                        @Size(max = SpaceBlock.MAX_BLOCKS) List<@NotNull @Valid SpaceBlock> blocks,
                        @Positive Integer revision, @NotNull @Size(max = 100) List<@NotNull @Valid RoleInput> roles) {
        public List<Space.SpecRole> specRoles() {
            return roles.stream().map(r -> new Space.SpecRole(SpecId.parse(r.specId()), r.role())).toList();
        }

        public Space forCreate() {
            if ((body == null) == (blocks == null)) {
                throw BusinessException.invalidInput("새 Space에는 body 또는 blocks 중 하나가 필요합니다.");
            }
            return Space.create(title, blocks == null ? SpaceMarkdown.parse(body) : blocks);
        }

        public Space forUpdate(String id) {
            if (revision == null) {
                throw BusinessException.invalidInput("수정할 Space의 revision이 필요합니다.");
            }
            if (blocks == null || body != null) {
                throw BusinessException.invalidInput("수정할 때는 body 대신 기존 ID를 포함한 blocks를 보내세요.");
            }
            return new Space(id, title, blocks, revision);
        }
    }
}
