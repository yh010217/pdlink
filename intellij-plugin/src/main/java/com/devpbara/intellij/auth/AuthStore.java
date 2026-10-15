package com.devpbara.intellij.auth;

import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.credentialStore.CredentialAttributes;
import com.intellij.credentialStore.CredentialAttributesKt;
import com.intellij.credentialStore.Credentials;
import com.intellij.ide.passwordSafe.PasswordSafe;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.components.Service;

/**
 * access token 보관 (T4-03). IDE PasswordSafe(OS 자격 증명 저장소)에 저장하고 메모리에도 들고 있는다.
 * 토큰은 받은 서버 주소와 묶어 저장 — 서버 주소를 바꾸면 무효 (Step 2 J-2-05와 같음).
 * refresh token 도입 시(C-09) 함께 보관.
 */
@Service(Service.Level.APP)
public final class AuthStore {

    private static final CredentialAttributes ATTRIBUTES =
            new CredentialAttributes(CredentialAttributesKt.generateServiceName("DEV-P-BARA", "accessToken"));

    /** 저장소에서 읽은 값. null이면 아직 안 읽음 */
    private volatile Stored cached;
    private volatile boolean loaded;

    public static AuthStore getInstance() {
        return ApplicationManager.getApplication().getService(AuthStore.class);
    }

    /** 현재 서버 주소에 유효한 토큰. 없으면 null. 처음 한 번은 PasswordSafe를 읽으므로 EDT에서 부르지 않는다. */
    public ActiveToken getToken() {
        Stored stored = load();
        if (stored == null) {
            return null;
        }
        long remainingMs = stored.expiresAt - System.currentTimeMillis();
        if (remainingMs <= 0 || !stored.serverUrl.equals(DevpbaraSettings.getInstance().serverUrl())) {
            return null;
        }
        return new ActiveToken(stored.accessToken, remainingMs / 1000);
    }

    /** 메모리에 읽어 둔 값만 보고 로그인 여부 판단 (EDT용, 아직 안 읽었으면 false) */
    public boolean isLoggedInCached() {
        Stored stored = cached;
        return stored != null
                && stored.expiresAt > System.currentTimeMillis()
                && stored.serverUrl.equals(DevpbaraSettings.getInstance().serverUrl());
    }

    public void save(String accessToken, long expiresInSeconds) {
        Stored stored = new Stored(accessToken,
                System.currentTimeMillis() + expiresInSeconds * 1000,
                DevpbaraSettings.getInstance().serverUrl());
        PasswordSafe.getInstance().set(ATTRIBUTES, new Credentials(stored.serverUrl + "|" + stored.expiresAt, accessToken));
        cached = stored;
        loaded = true;
    }

    public void clear() {
        boolean had = load() != null;
        cached = null;
        loaded = true;
        if (had) {
            PasswordSafe.getInstance().set(ATTRIBUTES, null);
        }
    }

    private Stored load() {
        if (loaded) {
            return cached;
        }
        synchronized (this) {
            if (!loaded) {
                cached = parse(PasswordSafe.getInstance().get(ATTRIBUTES));
                loaded = true;
            }
            return cached;
        }
    }

    private static Stored parse(Credentials credentials) {
        if (credentials == null || credentials.getUserName() == null) {
            return null;
        }
        String token = credentials.getPasswordAsString();
        String userName = credentials.getUserName();
        int sep = userName.lastIndexOf('|');
        if (token == null || token.isEmpty() || sep < 0) {
            return null;
        }
        try {
            return new Stored(token, Long.parseLong(userName.substring(sep + 1)), userName.substring(0, sep));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** 사용 가능한 토큰 */
    public record ActiveToken(String accessToken, long expiresInSeconds) {
    }

    private record Stored(String accessToken, long expiresAt, String serverUrl) {
    }
}
