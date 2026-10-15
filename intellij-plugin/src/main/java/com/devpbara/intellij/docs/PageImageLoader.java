package com.devpbara.intellij.docs;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import javax.imageio.ImageIO;

/**
 * 호버 문서용 페이지 이미지. 서명된 URL(J-03-01)이라 토큰 없이 받는다.
 * 문서 창이 원격 이미지를 직접 읽게 두지 않고 플러그인이 받아 축소해서 넘긴다 (IDE 버전별 동작 차이 회피).
 */
final class PageImageLoader {

    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    private static final HttpClient CLIENT = HttpClient.newBuilder()
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    record Scaled(BufferedImage image, int width, int height) {
    }

    private PageImageLoader() {
    }

    /** 실패하면 null (이미지 없이 문서 표시) */
    static Scaled load(String url, int maxWidth) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT).GET().build();
            HttpResponse<InputStream> response = CLIENT.send(request, HttpResponse.BodyHandlers.ofInputStream());
            if (response.statusCode() != 200) {
                response.body().close();
                return null;
            }
            BufferedImage original;
            try (InputStream body = response.body()) {
                original = ImageIO.read(body);
            }
            if (original == null) {
                return null;
            }
            return scale(original, maxWidth);
        } catch (IOException | IllegalArgumentException e) {
            return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        }
    }

    private static Scaled scale(BufferedImage original, int maxWidth) {
        int width = Math.min(maxWidth, original.getWidth());
        int height = Math.max(1, Math.round((float) original.getHeight() * width / original.getWidth()));
        if (width == original.getWidth()) {
            return new Scaled(original, width, height);
        }
        BufferedImage scaled = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = scaled.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(original, 0, 0, width, height, null);
        } finally {
            g.dispose();
        }
        return new Scaled(scaled, width, height);
    }
}
