package com.devpbara.infrastructure.image;

import com.devpbara.infrastructure.storage.FileStorage;
import java.awt.Color;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import javax.imageio.ImageIO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PagePreviewRenderer {

    private static final int MAX_EDGE = 1800;

    private final FileStorage fileStorage;

    /** 페이지 전체를 자르지 않고 축소한다. SPEC의 비율 좌표가 원본과 동일하다. */
    public byte[] renderJpeg(String imageKey) {
        try (var source = fileStorage.load(imageKey); var output = new ByteArrayOutputStream()) {
            BufferedImage original = ImageIO.read(source);
            if (original == null) {
                throw new IOException("페이지 이미지를 읽을 수 없습니다.");
            }
            double scale = Math.min(1.0, (double) MAX_EDGE / Math.max(original.getWidth(), original.getHeight()));
            int width = Math.max(1, (int) Math.round(original.getWidth() * scale));
            int height = Math.max(1, (int) Math.round(original.getHeight() * scale));
            BufferedImage preview = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            var graphics = preview.createGraphics();
            try {
                graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                graphics.drawImage(original, 0, 0, width, height, Color.WHITE, null);
            } finally {
                graphics.dispose();
            }
            ImageIO.write(preview, "jpeg", output);
            return output.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("페이지 미리보기를 만들 수 없습니다.", e);
        }
    }
}
