package com.devpbara.infrastructure.pdf;

import com.devpbara.infrastructure.image.PageImage;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.function.Consumer;
import javax.imageio.ImageIO;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.springframework.stereotype.Component;

/** Apache PDFBox로 PDF 페이지를 PNG로 렌더링한다. */
@Component
public class PdfBoxRenderer implements PdfRenderer {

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
            PDFRenderer renderer = new PDFRenderer(document);
            for (int i = 0; i < pageCount; i++) {
                BufferedImage image = renderer.renderImageWithDPI(i, dpi, ImageType.RGB);
                consumer.accept(new PageImage(toPng(image), "png", image.getWidth(), image.getHeight()));
            }
        } catch (InvalidPasswordException e) {
            throw new PdfRenderException("암호가 걸린 PDF는 올릴 수 없습니다.", e);
        } catch (IOException e) {
            throw new PdfRenderException("PDF를 읽을 수 없습니다.", e);
        }
    }

    private static byte[] toPng(BufferedImage image) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
