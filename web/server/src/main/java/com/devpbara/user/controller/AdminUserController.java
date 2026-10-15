package com.devpbara.user.controller;

import com.devpbara.common.security.LoginUser;
import com.devpbara.user.domain.UserStatus;
import com.devpbara.user.dto.UserResponse;
import com.devpbara.user.mapper.UserMapper;
import com.devpbara.user.service.UserService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 관리자 전용 회원 관리. 권한 검사는 SecurityConfig(/api/admin/** → ADMIN). */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;
    private final UserMapper userMapper;

    /** {@code ?status=PENDING}으로 승인 대기자만 조회. */
    @GetMapping
    public List<UserResponse> list(@RequestParam(required = false) UserStatus status) {
        return userService.listUsers(status).stream().map(userMapper::toResponse).toList();
    }

    @PostMapping("/{userId}/approve")
    public UserResponse approve(@PathVariable Long userId, @AuthenticationPrincipal Jwt jwt) {
        return userMapper.toResponse(userService.approve(userId, LoginUser.from(jwt).id()));
    }
}
