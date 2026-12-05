package com.devpbara.space.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.spec.domain.SpecId;
import java.util.UUID;

public record Space(String id, String title, String body, int revision) {

    public enum Role { REFERENCE, IMPLEMENTATION }

    public record SpecRole(SpecId specId, Role role) {
    }

    public static final String ID_PATTERN = "SPACE-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";

    public Space {
        if (id == null || !id.matches(ID_PATTERN)) {
            throw BusinessException.invalidInput("올바른 Space ID가 아닙니다.");
        }
        if (title == null || title.isBlank() || title.strip().length() > 200) {
            throw BusinessException.invalidInput("Space 제목은 1~200자여야 합니다.");
        }
        title = title.strip();
    }

    public static Space create(String title, String body) {
        return new Space("SPACE-" + UUID.randomUUID(), title, body, 1);
    }
}
