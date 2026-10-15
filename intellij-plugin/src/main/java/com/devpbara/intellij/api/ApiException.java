package com.devpbara.intellij.api;

/** 서버 응답 오류. 서버 에러 형식 {@code { "error": { "code", "message" } }}의 message를 담는다. */
public final class ApiException extends Exception {

    private final int status;
    private final String code;

    public ApiException(int status, String message, String code) {
        super(message);
        this.status = status;
        this.code = code;
    }

    /** HTTP 상태. 연결 실패 등 응답이 없으면 0 */
    public int status() {
        return status;
    }

    public String code() {
        return code;
    }
}
