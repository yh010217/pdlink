package com.devpbara.infrastructure.pdf;

import static org.assertj.core.api.Assertions.assertThat;

import com.devpbara.infrastructure.image.PageImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

class PdfBoxRendererTest {

    @Test
    void keepsExtractedTextOnItsPhysicalPageWhenThePreviousPageIsBlank() throws IOException {
        try (var document = new PDDocument(); var pdf = new ByteArrayOutputStream()) {
            document.addPage(new PDPage(PDRectangle.A6));
            var page = new PDPage(PDRectangle.A6);
            document.addPage(page);
            try (var stream = new PDPageContentStream(document, page)) {
                stream.beginText();
                stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10);
                stream.newLineAtOffset(15, 150);
                stream.showText("Cancel order");
                stream.endText();
            }
            document.save(pdf);

            var images = new ArrayList<PageImage>();
            new PdfBoxRenderer().render(pdf.toByteArray(), 36, 2, images::add);

            assertThat(images).hasSize(2);
            assertThat(images.get(0).searchText()).isNull();
            assertThat(images.get(1).searchText()).isEqualTo("Cancel order");
        }
    }
}
