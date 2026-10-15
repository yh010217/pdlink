package com.devpbara.file.service;

import com.devpbara.common.config.AppProperties;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * 파일(페이지 이미지) URL 서명.
 *
 * <p>모든 API는 로그인 필요(C-22)지만 {@code <img>}·IDE 호버 이미지는 Authorization 헤더를 보낼 수 없다.
 * 그래서 로그인한 사용자에게 내려주는 API 응답에만 만료 시각·서명이 붙은 URL을 넣고,
 * 파일 엔드포인트는 서명만 검사한다. URL이 유출돼도 만료 후에는 쓸 수 없다.
 *
 * <p>형식: {@code {PUBLIC_BASE_URL}/api/files/{key}?exp={epochSec}&sig={base64url(HMAC(key + "\n" + exp))}}
 */
@Component
public class FileUrlSigner {

    private static final String ALGORITHM = "HmacSHA256";
    public static final String PATH_PREFIX = "/api/files/";

    private final AppProperties appProperties;
    private final FileUrlProperties properties;
    private final Clock clock;
    private final SecretKeySpec key;

    public FileUrlSigner(AppProperties appProperties, FileUrlProperties properties, Clock clock) {
        this.appProperties = appProperties;
        this.properties = properties;
        this.clock = clock;
        this.key = new SecretKeySpec(properties.urlSecret().getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    /** 서명된 절대 URL. */
    public String signedUrl(String fileKey) {
        long ttl = properties.urlTtl().toSeconds();
        long now = clock.instant().getEpochSecond();
        // 다음 구간 경계 + ttl → 최소 ttl, 최대 2*ttl 유효. 같은 구간 안에서는 URL이 같아 캐시가 잘 맞는다.
        long exp = (now / ttl + 2) * ttl;
        return appProperties.publicBaseUrl() + PATH_PREFIX + encodePath(fileKey)
                + "?exp=" + exp + "&sig=" + sign(fileKey, exp);
    }

    /** 서명·만료 검사. */
    public boolean verify(String fileKey, long exp, String signature) {
        if (signature == null || exp < clock.instant().getEpochSecond()) {
            return false;
        }
        byte[] expected = sign(fileKey, exp).getBytes(StandardCharsets.US_ASCII);
        return MessageDigest.isEqual(expected, signature.getBytes(StandardCharsets.US_ASCII));
    }

    private String sign(String fileKey, long exp) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            byte[] digest = mac.doFinal((fileKey + "\n" + exp).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException("URL 서명 실패", e);
        }
    }

    /** key의 각 세그먼트를 URL 인코딩한다 ('/'는 유지). */
    private static String encodePath(String fileKey) {
        StringBuilder sb = new StringBuilder();
        for (String segment : fileKey.split("/")) {
            if (!sb.isEmpty()) {
                sb.append('/');
            }
            sb.append(URLEncoder.encode(segment, StandardCharsets.UTF_8).replace("+", "%20"));
        }
        return sb.toString();
    }
}
