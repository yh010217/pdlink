package com.devpbara.intellij.settings;

import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.components.PersistentStateComponent;
import com.intellij.openapi.components.Service;
import com.intellij.openapi.components.State;
import com.intellij.openapi.components.Storage;
import java.net.URI;

/**
 * 플러그인 설정 (IDE 전체 공통, T4-03). Settings › Tools › DEV-P-BARA.
 * 토큰은 여기가 아니라 PasswordSafe에 둔다 ({@link com.devpbara.intellij.auth.AuthStore}).
 */
@Service(Service.Level.APP)
@State(name = "DevpbaraSettings", storages = @Storage("devpbara.xml"))
public final class DevpbaraSettings implements PersistentStateComponent<DevpbaraSettings.State> {

    public static final String DEFAULT_SERVER_URL = "http://localhost:8085";

    /** 저장되는 값. 필드 이름이 곧 XML 속성 이름이라 바꾸지 않는다. */
    public static final class State {
        public String serverUrl = DEFAULT_SERVER_URL;
        public boolean codeVisionEnabled = true;
        public boolean hoverShowImage = true;
    }

    private State state = new State();

    public static DevpbaraSettings getInstance() {
        return ApplicationManager.getApplication().getService(DevpbaraSettings.class);
    }

    @Override
    public State getState() {
        return state;
    }

    @Override
    public void loadState(State loaded) {
        this.state = loaded;
    }

    /** 서버 주소 (끝의 '/' 제거). 비어 있으면 기본값. */
    public String serverUrl() {
        return normalizeServerUrl(state.serverUrl);
    }

    /** 서버 origin (scheme://host:port) — embed 메시지 대상 출처 */
    public String serverOrigin() {
        String url = serverUrl();
        try {
            URI uri = URI.create(url);
            if (uri.getScheme() == null || uri.getHost() == null) {
                return url;
            }
            return uri.getScheme() + "://" + uri.getHost() + (uri.getPort() == -1 ? "" : ":" + uri.getPort());
        } catch (IllegalArgumentException e) {
            return url;
        }
    }

    public boolean codeVisionEnabled() {
        return state.codeVisionEnabled;
    }

    public boolean hoverShowImage() {
        return state.hoverShowImage;
    }

    public static String normalizeServerUrl(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty()) {
            return DEFAULT_SERVER_URL;
        }
        return trimmed.replaceAll("/+$", "");
    }
}
