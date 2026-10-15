package com.devpbara.user.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.user.domain.User;
import com.devpbara.user.domain.UserStatus;
import com.devpbara.user.repository.UserRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 회원 조회 / 관리자 승인 (C-21). */
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public User getUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND, "회원이 없습니다: " + id));
    }

    @Transactional(readOnly = true)
    public List<User> listUsers(UserStatus status) {
        return userRepository.findAll(status);
    }

    @Transactional
    public User approve(Long userId, Long adminId) {
        User user = getUser(userId);
        user.approve(adminId, LocalDateTime.now(clock));
        return userRepository.save(user);
    }
}
