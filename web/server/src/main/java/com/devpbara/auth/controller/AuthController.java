package com.devpbara.auth.controller;

import com.devpbara.auth.dto.AuthRequests;
import com.devpbara.auth.dto.TokenResponse;
import com.devpbara.auth.service.AuthService;
import com.devpbara.common.security.LoginUser;
import com.devpbara.user.dto.UserResponse;
import com.devpbara.user.mapper.UserMapper;
import com.devpbara.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final UserMapper userMapper;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse signUp(@Valid @RequestBody AuthRequests.SignUp request) {
        return userMapper.toResponse(
                authService.signUp(request.loginId(), request.password(), request.displayName()));
    }

    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody AuthRequests.Login request) {
        return TokenResponse.from(authService.login(request.loginId(), request.password()));
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return userMapper.toResponse(userService.getUser(LoginUser.from(jwt).id()));
    }
}
