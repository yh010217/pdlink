package com.devpbara.user.domain;

import com.devpbara.common.error.BusinessException;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * 회원. 비밀번호는 해시만 가진다 (해시 방식은 Service의 PasswordEncoder 담당).
 * 가입 시 PENDING, 관리자가 승인하면 APPROVED (C-21).
 */
public class User {

    private static final Pattern LOGIN_ID_PATTERN = Pattern.compile("^[a-zA-Z0-9._-]{4,50}$");
    public static final int DISPLAY_NAME_MAX_LENGTH = 50;

    private final Long id;
    private final String loginId;
    private final String passwordHash;
    private final String displayName;
    private final UserRole role;
    private UserStatus status;
    private LocalDateTime approvedAt;
    private Long approvedBy;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private User(Long id, String loginId, String passwordHash, String displayName, UserRole role,
                 UserStatus status, LocalDateTime approvedAt, Long approvedBy,
                 LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.loginId = loginId;
        this.passwordHash = Objects.requireNonNull(passwordHash, "passwordHash");
        this.displayName = displayName;
        this.role = Objects.requireNonNull(role, "role");
        this.status = Objects.requireNonNull(status, "status");
        this.approvedAt = approvedAt;
        this.approvedBy = approvedBy;
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
    }

    /** 일반 가입: MEMBER, 승인 대기. id는 저장 시 발급된다. */
    public static User signUp(String loginId, String passwordHash, String displayName, LocalDateTime now) {
        return new User(null, validateLoginId(loginId), passwordHash, validateDisplayName(displayName),
                UserRole.MEMBER, UserStatus.PENDING, null, null, now, now);
    }

    /** 첫 가입자: 승인할 사람이 없으므로 ADMIN + 승인 상태로 만든다. */
    public static User firstAdmin(String loginId, String passwordHash, String displayName, LocalDateTime now) {
        return new User(null, validateLoginId(loginId), passwordHash, validateDisplayName(displayName),
                UserRole.ADMIN, UserStatus.APPROVED, now, null, now, now);
    }

    /** 저장된 상태로 복원한다 (Repository/Mapper 전용). */
    public static User restore(Long id, String loginId, String passwordHash, String displayName, UserRole role,
                               UserStatus status, LocalDateTime approvedAt, Long approvedBy,
                               LocalDateTime createdAt, LocalDateTime updatedAt) {
        return new User(Objects.requireNonNull(id, "id"), loginId, passwordHash, displayName, role,
                status, approvedAt, approvedBy, createdAt, updatedAt);
    }

    /** 관리자 승인. 이미 승인됐으면 아무 일도 하지 않는다. */
    public void approve(Long adminId, LocalDateTime now) {
        if (status == UserStatus.APPROVED) {
            return;
        }
        this.status = UserStatus.APPROVED;
        this.approvedAt = now;
        this.approvedBy = adminId;
        this.updatedAt = now;
    }

    /**
     * 로그인 가능 여부.
     *
     * @param approvalRequired 승인 강제 설정. 현재 기본 false → 승인 여부와 무관하게 로그인 가능 (C-21)
     */
    public boolean canLogin(boolean approvalRequired) {
        return !approvalRequired || status == UserStatus.APPROVED;
    }

    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }

    private static String validateLoginId(String loginId) {
        if (loginId == null || !LOGIN_ID_PATTERN.matcher(loginId).matches()) {
            throw BusinessException.invalidInput("아이디는 영문/숫자/._- 4~50자여야 합니다.");
        }
        return loginId;
    }

    private static String validateDisplayName(String displayName) {
        String trimmed = displayName == null ? "" : displayName.strip();
        if (trimmed.isEmpty() || trimmed.length() > DISPLAY_NAME_MAX_LENGTH) {
            throw BusinessException.invalidInput("이름은 1~" + DISPLAY_NAME_MAX_LENGTH + "자여야 합니다.");
        }
        return trimmed;
    }

    public Long getId() {
        return id;
    }

    public String getLoginId() {
        return loginId;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public UserRole getRole() {
        return role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public LocalDateTime getApprovedAt() {
        return approvedAt;
    }

    public Long getApprovedBy() {
        return approvedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
