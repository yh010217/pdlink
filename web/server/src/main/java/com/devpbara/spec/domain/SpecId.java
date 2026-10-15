package com.devpbara.spec.domain;

import com.devpbara.common.error.BusinessException;

/** 핀 공개 ID {@code SPEC-{n}}. 전역 유일, 재사용 금지 (C-03, C-11). n은 DB PK와 같다. */
public record SpecId(long value) {

    private static final String PREFIX = "SPEC-";

    public SpecId {
        if (value < 1) {
            throw BusinessException.invalidInput("스펙 ID는 1 이상이어야 합니다: " + value);
        }
    }

    public static SpecId of(long value) {
        return new SpecId(value);
    }

    /** {@code "SPEC-104"} 형식 문자열을 해석한다. */
    public static SpecId parse(String text) {
        if (text == null || !text.startsWith(PREFIX)) {
            throw BusinessException.invalidInput("스펙 ID 형식이 아닙니다: " + text);
        }
        try {
            return new SpecId(Long.parseLong(text.substring(PREFIX.length())));
        } catch (NumberFormatException e) {
            throw BusinessException.invalidInput("스펙 ID 형식이 아닙니다: " + text);
        }
    }

    @Override
    public String toString() {
        return PREFIX + value;
    }
}
