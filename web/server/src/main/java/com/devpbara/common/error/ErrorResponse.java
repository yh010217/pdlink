package com.devpbara.common.error;

/** 공통 에러 응답 {@code { "error": { "code": "...", "message": "..." } }}. */
public record ErrorResponse(Body error) {

    public record Body(String code, String message) {
    }

    public static ErrorResponse of(ErrorCode code, String message) {
        return new ErrorResponse(new Body(code.name(), message));
    }

    /** Jackson 없이 쓸 수 있는 JSON 문자열 (Security 필터 단계 응답용). */
    public static String json(ErrorCode code, String message) {
        return "{\"error\":{\"code\":\"" + code.name() + "\",\"message\":\"" + escape(message) + "\"}}";
    }

    private static String escape(String text) {
        return text.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n");
    }
}
