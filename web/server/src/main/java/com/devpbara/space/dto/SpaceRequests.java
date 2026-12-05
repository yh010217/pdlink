package com.devpbara.space.dto;

import com.devpbara.common.error.BusinessException;
import com.devpbara.space.domain.Space;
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

    public record Input(@NotBlank @Size(max = 200) String title, @NotNull @Size(max = 50_000) String body,
                        @Positive Integer revision, @NotNull @Size(max = 100) List<@NotNull @Valid RoleInput> roles) {
        public List<Space.SpecRole> specRoles() {
            return roles.stream().map(r -> new Space.SpecRole(SpecId.parse(r.specId()), r.role())).toList();
        }

        public Space forUpdate(String id) {
            if (revision == null) {
                throw BusinessException.invalidInput("수정할 Space의 revision이 필요합니다.");
            }
            return new Space(id, title, body, revision);
        }
    }
}
