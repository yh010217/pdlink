package com.devpbara.intellij.panel;

import com.devpbara.intellij.auth.AuthStore;
import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;
import com.intellij.openapi.Disposable;
import com.intellij.openapi.util.Disposer;
import com.intellij.ui.jcef.JBCefBrowser;
import com.intellij.ui.jcef.JBCefBrowserBase;
import com.intellij.ui.jcef.JBCefJSQuery;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.function.Consumer;
import javax.swing.JComponent;

/**
 * JCEF 브라우저 하나 (T4-05). 호스트 페이지 안 iframe으로 Step 1 embed 화면을 띄우고 메시지를 중계한다.
 *
 * <pre>
 * 플러그인 → 호스트 페이지(window.__devpbaraFromIde) → iframe postMessage({source:'devpbara-host'}, 서버 origin)
 * iframe postMessage({source:'devpbara'}) → 호스트 페이지 → JBCefJSQuery → 플러그인
 * </pre>
 * 규약은 web/client/src/shared/lib/embedBridge.ts (VS Code 패널과 같음).
 */
final class SpecBrowser implements Disposable {

    /** 서버에는 없는 경로 — {@link HostPageRequestHandler}가 가로챈다 */
    private static final String HOST_PATH = "/__devpbara_ide_host";
    private static final Gson GSON = new Gson();

    interface Callbacks {
        void loginRequired(SpecBrowser browser);

        void contentChanged(SpecBrowser source, String targetId);
    }

    private final String serverUrl;
    private final String serverOrigin;
    private final String hostUrl;
    private final Callbacks callbacks;
    private final JBCefBrowser browser;
    private final JBCefJSQuery fromPage;
    private volatile String hostHtml = "";
    private volatile boolean ready;

    SpecBrowser(String serverUrl, String serverOrigin, Callbacks callbacks) {
        this.serverUrl = serverUrl;
        this.serverOrigin = serverOrigin;
        this.hostUrl = serverUrl + HOST_PATH;
        this.callbacks = callbacks;

        browser = JBCefBrowser.createBuilder().build();
        // 브라우저가 실제로 만들어지기 전에 등록해야 한다
        fromPage = JBCefJSQuery.create((JBCefBrowserBase) browser);
        fromPage.addHandler(message -> {
            onPageMessage(message);
            return null;
        });
        browser.getJBCefClient().addRequestHandler(new HostPageRequestHandler(hostUrl, () -> hostHtml), browser.getCefBrowser());
        // embed 화면의 "웹에서 열기" 등 새 창 링크는 시스템 브라우저로
        browser.setOpenLinksInExternalBrowser(true);

        Disposer.register(this, fromPage);
        Disposer.register(this, browser);
    }

    String serverUrl() {
        return serverUrl;
    }

    JComponent component() {
        return browser.getComponent();
    }

    /** 스펙으로 이동. 페이지가 준비됐으면 goto 메시지, 아니면 호스트 페이지를 새로 로드 */
    void show(String specId, String theme) {
        if (ready) {
            post(Map.of("type", "goto", "specId", specId));
            return;
        }
        hostHtml = renderHostHtml(specId, theme);
        browser.loadURL(hostUrl + "?spec=" + URLEncoder.encode(specId, StandardCharsets.UTF_8));
    }

    void setTheme(String theme) {
        post(Map.of("type", "setTheme", "theme", theme));
    }

    /** 플러그인에 저장된 토큰을 iframe에 전달. 토큰이 없으면 false. PasswordSafe를 읽을 수 있어 백그라운드에서 호출 */
    boolean sendToken() {
        AuthStore.ActiveToken token = AuthStore.getInstance().getToken();
        if (token == null) {
            return false;
        }
        post(Map.of("type", "setToken", "accessToken", token.accessToken(), "expiresIn", token.expiresInSeconds()));
        return true;
    }

    private void onPageMessage(String json) {
        JsonObject message;
        try {
            JsonElement element = JsonParser.parseString(json);
            if (!element.isJsonObject()) {
                return;
            }
            message = element.getAsJsonObject();
        } catch (JsonParseException e) {
            return;
        }
        String type = message.has("type") ? message.get("type").getAsString() : "";
        switch (type) {
            case "ready" -> {
                ready = true;
                sendToken();
            }
            case "loginRequired" -> {
                if (!sendToken()) {
                    callbacks.loginRequired(this);
                }
            }
            case "specChanged", "spaceChanged" -> {
                JsonElement id = message.get(type.equals("specChanged") ? "specId" : "spaceId");
                String target = id != null && id.isJsonPrimitive() && id.getAsJsonPrimitive().isString()
                        ? id.getAsString() : null;
                callbacks.contentChanged(this, target);
            }
            default -> {
            }
        }
    }

    private void post(Map<String, ?> message) {
        if (!ready || browser.isDisposed()) {
            return;
        }
        String script = "window.__devpbaraFromIde && window.__devpbaraFromIde(" + GSON.toJson(message) + ");";
        browser.getCefBrowser().executeJavaScript(script, hostUrl, 0);
    }

    private String renderHostHtml(String specId, String theme) {
        String src = serverUrl + "/embed/view/" + URLEncoder.encode(specId, StandardCharsets.UTF_8) + "?theme=" + theme;
        String background = "dark".equals(theme) ? "#1e1f22" : "#ffffff";
        return """
                <!DOCTYPE html>
                <html lang="ko">
                <head>
                <meta charset="UTF-8">
                <style>
                  html, body { margin: 0; padding: 0; height: 100%%; overflow: hidden; background: %s; }
                  iframe { border: 0; width: 100%%; height: 100vh; display: block; }
                </style>
                </head>
                <body>
                <iframe id="viewer" src="%s"></iframe>
                <script>
                  const frame = document.getElementById('viewer');
                  const origin = new URL(%s).origin;
                  function toIde(payload) { %s }
                  window.addEventListener('message', (event) => {
                    const data = event.data;
                    if (!data || event.source !== frame.contentWindow || event.origin !== origin || data.source !== 'devpbara') return;
                    toIde(JSON.stringify(data));
                  });
                  window.__devpbaraFromIde = (message) => {
                    frame.contentWindow.postMessage(Object.assign({ source: 'devpbara-host' }, message), origin);
                  };
                </script>
                </body>
                </html>
                """.formatted(background, escapeAttr(src), GSON.toJson(serverOrigin), fromPage.inject("payload"));
    }

    private static String escapeAttr(String text) {
        return text.replace("&", "&amp;").replace("\"", "&quot;").replace("<", "&lt;");
    }

    @Override
    public void dispose() {
        ready = false;
    }
}
