package com.devpbara.common.error;

/**
 * API 에러 응답 {@code { error: { code, message } }}의 code와 HTTP 상태.
 * 도메인 객체에서도 사용하므로 Spring 타입(HttpStatus)에 의존하지 않는다.
 */
public enum ErrorCode {
    // 공통
    INVALID_INPUT(400),
    NOT_FOUND(404),
    CONFLICT(409),
    INTERNAL_ERROR(500),

    // 인증/회원
    UNAUTHORIZED(401),
    FORBIDDEN(403),
    INVALID_CREDENTIALS(401),
    USER_NOT_APPROVED(403),
    DUPLICATE_LOGIN_ID(409),
    USER_NOT_FOUND(404),

    // 문서/파일
    DOCUMENT_NOT_FOUND(404),
    PAGE_NOT_FOUND(404),
    DOCUMENT_DELETED(409),
    UNSUPPORTED_FILE(400),
    FILE_TOO_LARGE(413),
    FILE_NOT_FOUND(404),
    OCR_REQUIRED(422),

    // 스펙(핀)
    SPEC_NOT_FOUND(404),
    SPEC_DELETED(409),

    // GitLab 연동 (Step 3)
    GITLAB_NOT_CONFIGURED(503),
    GITLAB_PROJECT_NOT_FOUND(404),
    GITLAB_ERROR(502);

    private final int httpStatus;

    ErrorCode(int httpStatus) {
        this.httpStatus = httpStatus;
    }

    public int httpStatus() {
        return httpStatus;
    }
}
