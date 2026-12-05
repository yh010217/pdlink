package com.devpbara.infrastructure.pdf;

import com.devpbara.infrastructure.image.PageImage;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.Writer;
import java.util.function.Consumer;
import javax.imageio.ImageIO;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Apache PDFBox로 PDF 페이지를 PNG로 렌더링한다. */
@Component
public class PdfBoxRenderer implements PdfRenderer {

    private static final Logger log = LoggerFactory.getLogger(PdfBoxRenderer.class);

    @Override
    public void render(byte[] pdf, int dpi, int maxPages, Consumer<PageImage> consumer) {
        try (PDDocument document = Loader.loadPDF(pdf)) {
            int pageCount = document.getNumberOfPages();
            if (pageCount == 0) {
                throw new PdfRenderException("페이지가 없는 PDF입니다.");
            }
            if (pageCount > maxPages) {
                throw new PdfRenderException("PDF는 " + maxPages + "페이지까지 올릴 수 있습니다. (현재 " + pageCount + "페이지)");
            }
            String[] pageTexts = extractText(document);
            PDFRenderer renderer = new PDFRenderer(document);
            for (int i = 0; i < pageCount; i++) {
                BufferedImage image = renderer.renderImageWithDPI(i, dpi, ImageType.RGB);
                consumer.accept(new PageImage(toPng(image), "png", image.getWidth(), image.getHeight(), pageTexts[i]));
            }
        } catch (InvalidPasswordException e) {
            throw new PdfRenderException("암호가 걸린 PDF는 올릴 수 없습니다.", e);
        } catch (IOException e) {
            throw new PdfRenderException("PDF를 읽을 수 없습니다.", e);
        }
    }

    private static String[] extractText(PDDocument document) {
        String[] pages = new String[document.getNumberOfPages()];
        try {
            new PageTextStripper(pages).writeText(document, Writer.nullWriter());
        } catch (IOException | RuntimeException e) {
            log.warn("PDF 검색용 텍스트 추출에 실패했습니다. 이미지 렌더링은 계속합니다.", e);
        }
        return pages;
    }

    private static final class PageTextStripper extends PDFTextStripper {
        private static final int MAX_PAGE_CHARS = 32_000;
        private final String[] pages;
        private final StringBuilder text = new StringBuilder();

        private PageTextStripper(String[] pages) throws IOException {
            this.pages = pages;
            setSortByPosition(true);
        }

        @Override
        protected void startPage(PDPage page) {
            text.setLength(0);
        }

        @Override
        protected void writeString(String value) {
            int length = Math.min(value.length(), MAX_PAGE_CHARS - text.length());
            if (length > 0 && Character.isHighSurrogate(value.charAt(length - 1))) {
                length--;
            }
            text.append(value, 0, length);
        }

        @Override
        protected void writeWordSeparator() {
            writeString(" ");
        }

        @Override
        protected void writeLineSeparator() {
            writeString("\n");
        }

        @Override
        protected void endPage(PDPage page) {
            String extracted = text.toString().strip();
            if (!extracted.isBlank()) {
                pages[getCurrentPageNo() - 1] = extracted;
            }
        }
    }

    private static byte[] toPng(BufferedImage image) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
