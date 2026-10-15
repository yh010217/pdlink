package com.devpbara.infrastructure.jwt;

import com.devpbara.auth.service.IssuedTokens;
import com.devpbara.auth.service.TokenIssuer;
import com.devpbara.common.security.AuthProperties;
import com.devpbara.common.security.LoginUser;
import com.devpbara.user.domain.User;
import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

/** HS256 JWT access token 발급. 검증은 SecurityConfig의 JwtDecoder가 같은 키로 한다. */
@Component
@RequiredArgsConstructor
public class JwtTokenIssuer implements TokenIssuer {

    private static final String ISSUER = "devpbara";

    private final JwtEncoder jwtEncoder;
    private final AuthProperties authProperties;
    private final Clock clock;

    @Override
    public IssuedTokens issue(User user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(String.valueOf(user.getId()))
                .issuedAt(now)
                .expiresAt(now.plus(authProperties.accessTokenTtl()))
                .claim(LoginUser.CLAIM_LOGIN_ID, user.getLoginId())
                .claim(LoginUser.CLAIM_ROLE, user.getRole().name())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedTokens(token, authProperties.accessTokenTtl());
    }
}
