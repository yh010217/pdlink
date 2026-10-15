package com.devpbara.user.domain;

public enum UserStatus {
    /** 가입 후 관리자 승인 전. 현재는 승인 여부로 차별하지 않음 (C-21) */
    PENDING,
    APPROVED
}
