package com.devpbara.space.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.spec.domain.SpecId;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;

public record Space(String id, String title, List<SpaceBlock> blocks, int revision) {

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
        if (blocks == null || blocks.size() > SpaceBlock.MAX_BLOCKS
                || blocks.stream().mapToInt(block -> block.text().length()).sum() > SpaceBlock.MAX_TEXT) {
            throw BusinessException.invalidInput("Space 본문은 2,000개 블록, 50,000자까지 저장할 수 있습니다.");
        }
        var ids = new HashSet<UUID>();
        if (blocks.stream().anyMatch(block -> !ids.add(block.id()))) {
            throw BusinessException.invalidInput("Space 안에서 블록 ID는 중복될 수 없습니다.");
        }
        blocks = List.copyOf(blocks);
    }

    public static Space create(String title, List<SpaceBlock> blocks) {
        return new Space("SPACE-" + UUID.randomUUID(), title, blocks, 1);
    }

    public void validateChangesTo(Space updated) {
        var previous = new HashMap<UUID, SpaceBlock>();
        blocks.forEach(block -> previous.put(block.id(), block));
        for (SpaceBlock block : updated.blocks()) {
            SpaceBlock old = previous.get(block.id());
            if (old != null && old.changesSpecTarget(block)) {
                throw BusinessException.invalidInput("카드의 SPEC을 교체하려면 새 블록 ID가 필요합니다.");
            }
        }
    }

    public Space nextRevision() {
        return new Space(id, title, blocks, revision + 1);
    }
}
