package com.devpbara.intellij.panel;

import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;
import org.cef.browser.CefBrowser;
import org.cef.browser.CefFrame;
import org.cef.callback.CefCallback;
import org.cef.handler.CefRequestHandlerAdapter;
import org.cef.handler.CefResourceHandler;
import org.cef.handler.CefResourceHandlerAdapter;
import org.cef.handler.CefResourceRequestHandler;
import org.cef.handler.CefResourceRequestHandlerAdapter;
import org.cef.misc.BoolRef;
import org.cef.misc.IntRef;
import org.cef.misc.StringRef;
import org.cef.network.CefRequest;
import org.cef.network.CefResponse;

/**
 * 호스트 페이지 주소({서버}/__devpbara_ide_host)로 가는 요청만 가로채 플러그인이 만든 HTML을 돌려준다 (J-4-05-01).
 * 호스트 페이지가 서버와 같은 출처가 되어, 서버 CSP {@code frame-ancestors 'self'}를 web 수정 없이 통과한다.
 * 실제 서버로는 요청이 가지 않는다.
 */
final class HostPageRequestHandler extends CefRequestHandlerAdapter {

    private final String hostUrl;
    private final Supplier<String> html;

    HostPageRequestHandler(String hostUrl, Supplier<String> html) {
        this.hostUrl = hostUrl;
        this.html = html;
    }

    @Override
    public CefResourceRequestHandler getResourceRequestHandler(CefBrowser browser, CefFrame frame, CefRequest request,
            boolean isNavigation, boolean isDownload, String requestInitiator, BoolRef disableDefaultHandling) {
        String url = request.getURL();
        if (url == null || !(url.equals(hostUrl) || url.startsWith(hostUrl + "?") || url.startsWith(hostUrl + "#"))) {
            return null;
        }
        byte[] body = html.get().getBytes(StandardCharsets.UTF_8);
        return new CefResourceRequestHandlerAdapter() {
            @Override
            public CefResourceHandler getResourceHandler(CefBrowser browser, CefFrame frame, CefRequest request) {
                return new StaticHtmlHandler(body);
            }
        };
    }

    private static final class StaticHtmlHandler extends CefResourceHandlerAdapter {
        private final byte[] body;
        private int offset;

        StaticHtmlHandler(byte[] body) {
            this.body = body;
        }

        @Override
        public boolean processRequest(CefRequest request, CefCallback callback) {
            callback.Continue();
            return true;
        }

        @Override
        public void getResponseHeaders(CefResponse response, IntRef responseLength, StringRef redirectUrl) {
            response.setStatus(200);
            response.setMimeType("text/html");
            response.setHeaderByName("Content-Type", "text/html; charset=utf-8", true);
            response.setHeaderByName("Cache-Control", "no-store", true);
            responseLength.set(body.length);
        }

        @Override
        public boolean readResponse(byte[] dataOut, int bytesToRead, IntRef bytesRead, CefCallback callback) {
            if (offset >= body.length) {
                bytesRead.set(0);
                return false;
            }
            int count = Math.min(bytesToRead, body.length - offset);
            System.arraycopy(body, offset, dataOut, 0, count);
            offset += count;
            bytesRead.set(count);
            return true;
        }
    }
}
