package com.devpbara.document.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.infrastructure.image.ImageInspector;
import com.devpbara.infrastructure.image.PageImage;
import com.devpbara.infrastructure.pdf.PdfRenderException;
import com.devpbara.infrastructure.pdf.PdfRenderer;
import com.devpbara.infrastructure.pptx.PptxRenderException;
import com.devpbara.infrastructure.pptx.PptxRenderer;
import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 업로드 파일들을 페이지 이미지 목록으로 바꾼다. 파일 순서 = 페이지 순서. 섞어서 올려도 된다.
 * <ul>
 *   <li>이미지 1개 → 1페이지 (원본 그대로 저장)</li>
 *   <li>PDF 1개 → N페이지 (PNG 렌더링, C-20)</li>
 *   <li>PPTX 1개 → 슬라이드 수만큼 (PNG 렌더링, T1-12)</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class PageImageConverter {

    private final ImageInspector imageInspector;
    private final PdfRenderer pdfRenderer;
    private final PptxRenderer pptxRenderer;
    private final UploadProperties properties;

    public List<PageImage> convert(List<UploadedFile> files) {
        if (files == null || files.isEmpty()) {
            throw BusinessException.invalidInput("업로드할 파일이 없습니다.");
        }
        List<PageImage> pages = new ArrayList<>();
        for (UploadedFile file : files) {
            convert(file, pages::add);
        }
        return pages;
    }

    /** 접수 단계에서는 헤더만 본다. ZIP 내부의 PPTX 구조와 PDF 페이지는 변환 단계에서 확인한다. */
    public void validateUpload(String name, InputStream content) throws IOException {
        var input = new BufferedInputStream(content);
        input.mark(5);
        byte[] header = input.readNBytes(5);
        if (ImageInspector.isPdf(header) || isZipHeader(header)) {
            return;
        }
        input.reset();
        checkedImage(name, imageInspector.inspect(input));
    }

    public void convert(UploadedFile file, Consumer<PageImage> consumer) {
        if (ImageInspector.isPdf(file.content())) {
            renderPdf(file, consumer);
        } else if (pptxRenderer.isPptx(file.content())) {
            renderPptx(file, consumer);
        } else {
            var info = checkedImage(file.originalName(), imageInspector.inspect(file.content()));
            consumer.accept(new PageImage(file.content(), info.extension(), info.width(), info.height()));
        }
    }

    private static boolean isZipHeader(byte[] header) {
        return header.length >= 4 && header[0] == 'P' && header[1] == 'K' && header[2] == 3 && header[3] == 4;
    }

    private void renderPdf(UploadedFile file, Consumer<PageImage> consumer) {
        try {
            pdfRenderer.render(file.content(), properties.pdfRenderDpi(), properties.maxPdfPages(), consumer);
        } catch (PdfRenderException e) {
            throw new BusinessException(ErrorCode.UNSUPPORTED_FILE, file.originalName() + ": " + e.getMessage());
        }
    }

    private void renderPptx(UploadedFile file, Consumer<PageImage> consumer) {
        try {
            pptxRenderer.render(file.content(), properties.slideRenderWidth(), properties.maxPdfPages(), consumer);
        } catch (PptxRenderException e) {
            throw new BusinessException(ErrorCode.UNSUPPORTED_FILE, file.originalName() + ": " + e.getMessage());
        }
    }

    private ImageInspector.ImageInfo checkedImage(String name, Optional<ImageInspector.ImageInfo> inspected) {
        ImageInspector.ImageInfo info = inspected
                .orElseThrow(() -> new BusinessException(ErrorCode.UNSUPPORTED_FILE,
                        name + ": PNG/JPG/GIF/WEBP 이미지, PDF, PPTX만 올릴 수 있습니다."));
        if ((long) info.width() * info.height() > properties.maxImagePixels()) {
            throw new BusinessException(ErrorCode.FILE_TOO_LARGE,
                    name + ": 이미지 해상도가 너무 큽니다. (" + info.width() + "x" + info.height() + ")");
        }
        return info;
    }
}
