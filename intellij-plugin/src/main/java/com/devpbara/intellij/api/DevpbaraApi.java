package com.devpbara.intellij.api;

import com.devpbara.intellij.auth.AuthStore;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * DEV-P-BARA 서버 API (T4-03). 모든 API는 Bearer 토큰 필요 (C-22). 401이면 저장된 토큰을 지운다.
 * 블로킹 호출이므로 백그라운드 스레드에서만 부른다.
 */
public final class DevpbaraApi {

    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    private static final Gson GSON = new Gson();
    private static final HttpClient CLIENT = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1) // 평문 HTTP 프록시에서 h2c 업그레이드 요청을 피한다.
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    private DevpbaraApi() {
    }

    /** 로그인 → 토큰 저장 */
    public static void login(String loginId, String password) throws ApiException {
        JsonObject body = new JsonObject();
        body.addProperty("loginId", loginId);
        body.addProperty("password", password);
        HttpRequest.Builder request = newRequest("/api/auth/login")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(GSON.toJson(body), StandardCharsets.UTF_8));
        LoginResponse response = send(request, LoginResponse.class, false);
        if (response == null || response.accessToken == null) {
            throw new ApiException(0, "로그인 응답이 올바르지 않습니다.", null);
        }
        AuthStore.getInstance().save(response.accessToken, response.expiresIn);
    }

    /** 스펙 메타데이터 조회. 예외 대신 결과 종류로 돌려준다. */
    public static SpecLookup lookupSpec(String specId) {
        try {
            String path = "/api/specs/" + URLEncoder.encode(specId, StandardCharsets.UTF_8);
            SpecDetail spec = send(newRequest(path).GET(), SpecDetail.class, true);
            return new SpecLookup.Found(spec);
        } catch (ApiException e) {
            if (e.status() == 401) {
                return new SpecLookup.Unauthorized();
            }
            if (e.status() == 404 || e.status() == 400) {
                return new SpecLookup.NotFound();
            }
            return new SpecLookup.Failed(e.getMessage());
        }
    }

    private static HttpRequest.Builder newRequest(String path) throws ApiException {
        String url = DevpbaraSettings.getInstance().serverUrl() + path;
        try {
            return HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT).header("Accept", "application/json");
        } catch (IllegalArgumentException e) {
            throw new ApiException(0, "서버 주소가 올바르지 않습니다: " + url, null);
        }
    }

    private static <T> T send(HttpRequest.Builder builder, Class<T> type, boolean withAuth) throws ApiException {
        if (withAuth) {
            AuthStore.ActiveToken token = AuthStore.getInstance().getToken();
            if (token == null) {
                throw new ApiException(401, "로그인이 필요합니다.", null);
            }
            builder.header("Authorization", "Bearer " + token.accessToken());
        }

        HttpResponse<String> response;
        try {
            response = CLIENT.send(builder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new ApiException(0, "서버에 연결할 수 없습니다 (" + DevpbaraSettings.getInstance().serverUrl() + "): "
                    + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()), null);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ApiException(0, "요청이 취소되었습니다.", null);
        }

        int status = response.statusCode();
        if (status < 200 || status >= 300) {
            if (status == 401 && withAuth) {
                AuthStore.getInstance().clear();
            }
            ErrorBody error = parse(response.body(), ErrorBody.class);
            String message = error != null && error.error != null && error.error.message != null
                    ? error.error.message
                    : "요청 실패 (" + status + ")";
            throw new ApiException(status, message, error != null && error.error != null ? error.error.code : null);
        }
        T body = parse(response.body(), type);
        if (body == null) {
            throw new ApiException(status, "서버 응답을 읽을 수 없습니다.", null);
        }
        return body;
    }

    private static <T> T parse(String json, Class<T> type) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return GSON.fromJson(json, type);
        } catch (JsonParseException e) {
            return null;
        }
    }

    private static final class LoginResponse {
        String accessToken;
        long expiresIn;
    }

    private static final class ErrorBody {
        ErrorDetail error;
    }

    private static final class ErrorDetail {
        String code;
        String message;
    }
}
