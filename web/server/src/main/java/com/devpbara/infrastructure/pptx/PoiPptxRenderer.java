package com.devpbara.infrastructure.pptx;

import com.devpbara.infrastructure.image.PageImage;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.Rectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.function.Consumer;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.imageio.ImageIO;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.springframework.stereotype.Component;

/**
 * Apache POI(XSLF)로 PPTX 슬라이드를 PNG로 렌더링한다.
 * 글꼴은 서버 OS에 설치된 것을 쓴다 — 없는 글꼴은 대체 글꼴로 그려져 원본과 다를 수 있다.
 */
@Component
public class PoiPptxRenderer implements PptxRenderer {

    private static final String PRESENTATION_ENTRY = "ppt/presentation.xml";

    @Override
    public void render(byte[] pptx, int targetWidth, int maxSlides, Consumer<PageImage> consumer) {
        try (XMLSlideShow show = new XMLSlideShow(new ByteArrayInputStream(pptx))) {
            List<XSLFSlide> slides = show.getSlides();
            if (slides.isEmpty()) {
                throw new PptxRenderException("슬라이드가 없는 파일입니다.");
            }
            if (slides.size() > maxSlides) {
                throw new PptxRenderException(
                        "PPTX는 " + maxSlides + "장까지 올릴 수 있습니다. (현재 " + slides.size() + "장)");
            }
            Dimension size = show.getPageSize();
            double scale = (double) targetWidth / size.width;
            int width = targetWidth;
            int height = (int) Math.round(size.height * scale);
            for (XSLFSlide slide : slides) {
                consumer.accept(new PageImage(renderSlide(slide, size, scale, width, height), "png", width, height));
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof PptxRenderException pptxError) {
                throw pptxError;
            }
            throw new PptxRenderException("PPTX를 읽을 수 없습니다.", e);
        }
    }

    @Override
    public boolean isPptx(byte[] content) {
        if (content.length < 4 || content[0] != 'P' || content[1] != 'K') {
            return false;
        }
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(content))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (PRESENTATION_ENTRY.equals(entry.getName())) {
                    return true;
                }
            }
            return false;
        } catch (IOException e) {
            return false;
        }
    }

    private static byte[] renderSlide(XSLFSlide slide, Dimension size, double scale, int width, int height)
            throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_FRACTIONALMETRICS, RenderingHints.VALUE_FRACTIONALMETRICS_ON);
            g.setPaint(Color.WHITE);
            g.fill(new Rectangle2D.Float(0, 0, width, height));
            g.scale(scale, scale);
            g.setClip(new Rectangle2D.Float(0, 0, size.width, size.height));
            slide.draw(g);
        } finally {
            g.dispose();
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
