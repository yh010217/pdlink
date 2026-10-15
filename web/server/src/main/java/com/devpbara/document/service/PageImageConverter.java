package com.devpbara.document.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.infrastructure.image.ImageInspector;
import com.devpbara.infrastructure.image.PageImage;
import com.devpbara.infrastructure.pdf.PdfRenderException;
import com.devpbara.infrastructure.pdf.PdfRenderer;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 업로드 파일들을 페이지 이미지 목록으로 바꾼다. 파일 순서 = 페이지 순서.
 * 이미지 1개 → 1페이지(원본 그대로 저장), PDF 1개 → N페이지(PNG 렌더링, C-20). 섞어서 올려도 된다.
 */
@Component
@RequiredArgsConstructor
public class PageImageConverter {

    private final ImageInspector imageInspector;
    private final PdfRenderer pdfRenderer;
    private final UploadProperties properties;

    public List<PageImage> convert(List<UploadedFile> files) {
        if (files == null || files.isEmpty()) {
            throw BusinessException.invalidInput("업로드할 파일이 없습니다.");
        }
        List<PageImage> pages = new ArrayList<>();
        for (UploadedFile file : files) {
            if (ImageInspector.isPdf(file.content())) {
                renderPdf(file, pages);
            } else {
                pages.add(toImagePage(file));
            }
        }
        return pages;
    }

    private void renderPdf(UploadedFile file, List<PageImage> pages) {
        try {
            pdfRenderer.render(file.content(), properties.pdfRenderDpi(), properties.maxPdfPages(), pages::add);
        } catch (PdfRenderException e) {
            throw new BusinessException(ErrorCode.UNSUPPORTED_FILE, file.originalName() + ": " + e.getMessage());
        }
    }

    private PageImage toImagePage(UploadedFile file) {
        ImageInspector.ImageInfo info = imageInspector.inspect(file.content())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNSUPPORTED_FILE,
                        file.originalName() + ": PNG/JPG/GIF/WEBP 이미지 또는 PDF만 올릴 수 있습니다."));
        if ((long) info.width() * info.height() > properties.maxImagePixels()) {
            throw new BusinessException(ErrorCode.FILE_TOO_LARGE,
                    file.originalName() + ": 이미지 해상도가 너무 큽니다. (" + info.width() + "x" + info.height() + ")");
        }
        return new PageImage(file.content(), info.extension(), info.width(), info.height());
    }
}
