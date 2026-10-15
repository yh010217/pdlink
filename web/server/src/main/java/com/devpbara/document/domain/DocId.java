package com.devpbara.document.domain;

import com.devpbara.common.error.BusinessException;

/** 문서 공개 ID {@code DOC-{n}}. n은 DB PK와 같다. */
public record DocId(long value) {

    private static final String PREFIX = "DOC-";

    public DocId {
        if (value < 1) {
            throw BusinessException.invalidInput("문서 ID는 1 이상이어야 합니다: " + value);
        }
    }

    public static DocId of(long value) {
        return new DocId(value);
    }

    /** {@code "DOC-12"} 형식 문자열을 해석한다. */
    public static DocId parse(String text) {
        if (text == null || !text.startsWith(PREFIX)) {
            throw BusinessException.invalidInput("문서 ID 형식이 아닙니다: " + text);
        }
        try {
            return new DocId(Long.parseLong(text.substring(PREFIX.length())));
        } catch (NumberFormatException e) {
            throw BusinessException.invalidInput("문서 ID 형식이 아닙니다: " + text);
        }
    }

    @Override
    public String toString() {
        return PREFIX + value;
    }
}
