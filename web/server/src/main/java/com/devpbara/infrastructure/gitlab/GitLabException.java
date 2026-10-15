package com.devpbara.infrastructure.gitlab;

/** GitLab 호출 실패. status는 HTTP 상태(연결 실패·미설정이면 0). */
public class GitLabException extends RuntimeException {

    private final int status;

    public GitLabException(int status, String message) {
        super(message);
        this.status = status;
    }

    public GitLabException(int status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public int status() {
        return status;
    }

    public boolean notFound() {
        return status == 404;
    }
}
