package com.devpbara.infrastructure.image;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.stereotype.Component;

/**
 * 업로드 파일의 실제 이미지 형식과 크기를 읽는다. 확장자·Content-Type은 믿지 않고 파일 내용으로 판단한다.
 * 전체 디코딩 없이 헤더만 읽는다. WebP는 TwelveMonkeys ImageIO 플러그인으로 읽는다.
 */
@Component
public class ImageInspector {

    /** ImageIO 형식 이름 → 저장 확장자. 여기 없는 형식은 지원하지 않는다. */
    private static final Map<String, String> SUPPORTED = Map.of(
            "png", "png",
            "jpeg", "jpg",
            "jpg", "jpg",
            "gif", "gif",
            "webp", "webp");

    public record ImageInfo(String extension, int width, int height) {
    }

    /** 지원하는 이미지면 형식·크기, 아니면 empty. */
    public Optional<ImageInfo> inspect(byte[] content) {
        return inspect(new ByteArrayInputStream(content));
    }

    public Optional<ImageInfo> inspect(InputStream content) {
        try (var in = new MemoryCacheImageInputStream(content)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            while (readers.hasNext()) {
                ImageReader reader = readers.next();
                try {
                    String extension = SUPPORTED.get(reader.getFormatName().toLowerCase(Locale.ROOT));
                    if (extension == null) {
                        continue;
                    }
                    reader.setInput(in, true, true);
                    return Optional.of(new ImageInfo(extension, reader.getWidth(0), reader.getHeight(0)));
                } finally {
                    reader.dispose();
                }
            }
            return Optional.empty();
        } catch (IOException | RuntimeException e) {
            return Optional.empty();
        }
    }

    public static boolean isPdf(byte[] content) {
        return content.length >= 5
                && content[0] == '%' && content[1] == 'P' && content[2] == 'D' && content[3] == 'F' && content[4] == '-';
    }
}
