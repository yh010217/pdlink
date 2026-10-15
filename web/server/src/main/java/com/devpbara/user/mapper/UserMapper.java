package com.devpbara.user.mapper;

import com.devpbara.user.domain.User;
import com.devpbara.user.dto.UserResponse;
import com.devpbara.user.repository.UserJpaEntity;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public User toDomain(UserJpaEntity entity) {
        return User.restore(entity.getId(), entity.getLoginId(), entity.getPasswordHash(), entity.getDisplayName(),
                entity.getRole(), entity.getStatus(), entity.getApprovedAt(), entity.getApprovedBy(),
                entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public UserJpaEntity toNewEntity(User user) {
        return new UserJpaEntity(user.getLoginId(), user.getPasswordHash(), user.getDisplayName(), user.getRole(),
                user.getStatus(), user.getApprovedAt(), user.getApprovedBy(),
                user.getCreatedAt(), user.getUpdatedAt());
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getLoginId(), user.getDisplayName(),
                user.getRole().name(), user.getStatus().name(), user.getCreatedAt());
    }
}
