package com.devpbara.common.security;

import com.devpbara.common.config.AppProperties;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.common.error.ErrorResponse;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * 인증 설정 (C-09, C-22).
 * <ul>
 *   <li>{@code Authorization: Bearer <accessToken>} 검증 — Spring Security OAuth2 Resource Server(JWT, HS256)</li>
 *   <li>공개: 헬스체크, 회원가입, 로그인, 서명된 파일 URL, FE 정적 파일. 그 외 {@code /api/**}는 로그인 필요</li>
 *   <li>{@code /api/admin/**}는 ADMIN</li>
 * </ul>
 */
@Configuration
public class SecurityConfig {

    private static final RequestMatcher MCP_PATH = PathPatternRequestMatcher.pathPattern("/api/mcp");

    /** 토큰 없이 접근 가능한 경로. 이 경로에서는 Authorization 헤더를 무시한다(만료 토큰이 붙어도 통과). */
    private static final RequestMatcher PUBLIC_PATHS = new OrRequestMatcher(
            PathPatternRequestMatcher.pathPattern(HttpMethod.GET, "/api/health"),
            PathPatternRequestMatcher.pathPattern(HttpMethod.POST, "/api/auth/signup"),
            PathPatternRequestMatcher.pathPattern(HttpMethod.POST, "/api/auth/login"),
            // 파일은 <img> 태그로 불러야 해서 헤더 대신 URL 서명으로 보호 (FileController)
            PathPatternRequestMatcher.pathPattern(HttpMethod.GET, "/api/files/**"),
            // GitLab Webhook — X-Gitlab-Token(시크릿)으로 보호 (GitLabWebhookService)
            PathPatternRequestMatcher.pathPattern(HttpMethod.POST, "/api/gitlab/webhook"));

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, AppProperties appProperties) throws Exception {
        http
                // embed 모드(T1-11): X-Frame-Options 대신 CSP frame-ancestors로 허용 출처만 iframe 허용
                .headers(headers -> headers
                        .frameOptions(frame -> frame.disable())
                        .contentSecurityPolicy(csp -> csp.policyDirectives(
                                "frame-ancestors " + appProperties.embedFrameAncestors())))
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(PUBLIC_PATHS).permitAll()
                        .requestMatchers(request -> MCP_PATH.matches(request)
                                && request.getHeader(HttpHeaders.ORIGIN) != null).denyAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/**").authenticated()
                        // FE 정적 파일·화면 경로(단일 jar 배포). 화면의 로그인 검사는 FE가, 데이터는 위 API 규칙이 보호
                        .anyRequest().permitAll())
                .oauth2ResourceServer(oauth -> oauth
                        .bearerTokenResolver(bearerTokenResolver())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                        .authenticationEntryPoint((req, res, e) -> writeUnauthorized(req, res)))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, e) -> writeUnauthorized(req, res))
                        .accessDeniedHandler((req, res, e) -> writeError(res, ErrorCode.FORBIDDEN,
                                "권한이 없습니다.")));
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    public JwtEncoder jwtEncoder(AuthProperties properties) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey(properties)));
    }

    @Bean
    public JwtDecoder jwtDecoder(AuthProperties properties) {
        return NimbusJwtDecoder.withSecretKey(secretKey(properties)).macAlgorithm(MacAlgorithm.HS256).build();
    }

    private static BearerTokenResolver bearerTokenResolver() {
        DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
        return (HttpServletRequest request) -> PUBLIC_PATHS.matches(request) ? null : delegate.resolve(request);
    }

    /** 토큰의 role 클레임(ADMIN/MEMBER) → 권한 ROLE_ADMIN / ROLE_MEMBER. */
    private static JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(LoginUser.CLAIM_ROLE);
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    private static SecretKey secretKey(AuthProperties properties) {
        return new SecretKeySpec(properties.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    private static void writeError(HttpServletResponse response, ErrorCode code, String message) throws IOException {
        response.setStatus(code.httpStatus());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(ErrorResponse.json(code, message));
    }

    private static void writeUnauthorized(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (MCP_PATH.matches(request)) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
        }
        writeError(response, ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
    }
}
