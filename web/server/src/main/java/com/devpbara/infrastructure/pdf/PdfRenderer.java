package com.devpbara.infrastructure.pdf;

import com.devpbara.infrastructure.image.PageImage;
import java.util.function.Consumer;

/** PDF → 페이지 이미지 변환 (C-20: 서버 변환). 구현 라이브러리를 Service에서 숨긴다. */
public interface PdfRenderer {

    /**
     * 각 페이지를 이미지로 렌더링해 순서대로 consumer에 넘긴다 (전체를 메모리에 모으지 않기 위해).
     *
     * @throws PdfRenderException 열 수 없는 PDF(손상·암호), 페이지 수 초과 등
     */
    void render(byte[] pdf, int dpi, int maxPages, Consumer<PageImage> consumer);
}
