package com.devpbara.common.error;

/** 비즈니스 규칙 위반. 전역 예외 핸들러(T1-04)가 {@link ErrorCode}로 응답을 만든다. */
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    public BusinessException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public static BusinessException invalidInput(String message) {
        return new BusinessException(ErrorCode.INVALID_INPUT, message);
    }

    public ErrorCode errorCode() {
        return errorCode;
    }
}
