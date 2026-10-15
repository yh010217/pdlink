package com.devpbara.user.repository;

import com.devpbara.user.domain.UserRole;
import com.devpbara.user.domain.UserStatus;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String loginId;
    private String passwordHash;
    private String displayName;

    @Enumerated(EnumType.STRING)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    private UserStatus status;

    private LocalDateTime approvedAt;
    private Long approvedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public UserJpaEntity(String loginId, String passwordHash, String displayName, UserRole role,
                         UserStatus status, LocalDateTime approvedAt, Long approvedBy,
                         LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.loginId = loginId;
        this.passwordHash = passwordHash;
        this.displayName = displayName;
        this.role = role;
        this.status = status;
        this.approvedAt = approvedAt;
        this.approvedBy = approvedBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public void updateApproval(UserStatus status, LocalDateTime approvedAt, Long approvedBy, LocalDateTime updatedAt) {
        this.status = status;
        this.approvedAt = approvedAt;
        this.approvedBy = approvedBy;
        this.updatedAt = updatedAt;
    }
}
