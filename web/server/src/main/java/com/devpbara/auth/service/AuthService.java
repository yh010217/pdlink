package com.devpbara.auth.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.common.security.AuthProperties;
import com.devpbara.user.domain.User;
import com.devpbara.user.repository.UserRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 회원가입 / 로그인 (C-21: 가입 즉시 사용 가능, 승인 강제는 설정으로). */
@Service
@RequiredArgsConstructor
public class AuthService {

    public static final int PASSWORD_MIN_LENGTH = 8;
    public static final int PASSWORD_MAX_LENGTH = 100;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenIssuer tokenIssuer;
    private final AuthProperties authProperties;
    private final Clock clock;

    /** 가입. 첫 가입자는 ADMIN(승인됨), 이후는 MEMBER(승인 대기). */
    @Transactional
    public User signUp(String loginId, String rawPassword, String displayName) {
        validatePassword(rawPassword);
        if (userRepository.existsByLoginId(loginId)) {
            throw new BusinessException(ErrorCode.DUPLICATE_LOGIN_ID, "이미 사용 중인 아이디입니다.");
        }
        LocalDateTime now = LocalDateTime.now(clock);
        String hash = passwordEncoder.encode(rawPassword);
        User user = userRepository.isEmpty()
                ? User.firstAdmin(loginId, hash, displayName, now)
                : User.signUp(loginId, hash, displayName, now);
        try {
            return userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(ErrorCode.DUPLICATE_LOGIN_ID, "이미 사용 중인 아이디입니다.");
        }
    }

    @Transactional(readOnly = true)
    public IssuedTokens login(String loginId, String rawPassword) {
        User user = userRepository.findByLoginId(loginId)
                .filter(u -> passwordEncoder.matches(rawPassword, u.getPasswordHash()))
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_CREDENTIALS,
                        "아이디 또는 비밀번호가 올바르지 않습니다."));
        if (!user.canLogin(authProperties.approvalRequired())) {
            throw new BusinessException(ErrorCode.USER_NOT_APPROVED, "관리자 승인 후 로그인할 수 있습니다.");
        }
        return tokenIssuer.issue(user);
    }

    private static void validatePassword(String rawPassword) {
        if (rawPassword == null
                || rawPassword.length() < PASSWORD_MIN_LENGTH
                || rawPassword.length() > PASSWORD_MAX_LENGTH) {
            throw BusinessException.invalidInput(
                    "비밀번호는 " + PASSWORD_MIN_LENGTH + "~" + PASSWORD_MAX_LENGTH + "자여야 합니다.");
        }
    }
}
