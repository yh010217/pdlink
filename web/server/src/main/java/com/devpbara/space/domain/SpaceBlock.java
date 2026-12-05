package com.devpbara.space.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.spec.domain.SpecId;
import java.util.UUID;

public record SpaceBlock(UUID id, Type type, String text, Integer level, Integer start, String language, String label) {

    public enum Type { PARAGRAPH, HEADING, BULLET, NUMBERED, CODE, SPEC, MARKDOWN }

    public static final int MAX_TEXT = 50_000;
    public static final int MAX_BLOCKS = 2_000;

    public SpaceBlock {
        if (id == null || type == null || text == null || text.length() > MAX_TEXT) {
            throw BusinessException.invalidInput("블록 ID, 유형 및 본문을 확인하세요.");
        }
        text = text.replace("\r\n", "\n").replace('\r', '\n');
        if (type == Type.HEADING && (level == null || level < 1 || level > 6)
                || type != Type.HEADING && level != null
                || start != null && (type != Type.NUMBERED || start < 0 || start > 999_999_999)
                || language != null && (type != Type.CODE || language.length() > 100
                        || language.contains("\n") || language.contains("\r"))
                || label != null && (type != Type.SPEC || label.length() > 100
                        || label.matches("(?s).*[\\[\\]|\\r\\n].*"))) {
            throw BusinessException.invalidInput("블록의 유형과 속성이 맞지 않습니다.");
        }
        if (type == Type.SPEC) {
            if (!text.matches("SPEC-[1-9]\\d{0,18}")) {
                throw BusinessException.invalidInput("올바른 SPEC ID를 입력하세요.");
            }
            SpecId.parse(text);
        }
    }

    public boolean changesSpecTarget(SpaceBlock other) {
        return (type == Type.SPEC || other.type == Type.SPEC)
                && (type != other.type || !text.equals(other.text));
    }

    public String discussionExcerpt() {
        String excerpt = (type == Type.SPEC && label != null ? text + " · " + label : text)
                .strip().replaceAll("\\s+", " ");
        int length = excerpt.codePointCount(0, excerpt.length());
        return length <= 160 ? excerpt : excerpt.substring(0, excerpt.offsetByCodePoints(0, 159)) + "…";
    }
}
