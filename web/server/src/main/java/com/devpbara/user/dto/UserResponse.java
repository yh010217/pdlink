package com.devpbara.user.dto;

import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String loginId,
        String displayName,
        String role,
        String status,
        LocalDateTime createdAt) {
}
