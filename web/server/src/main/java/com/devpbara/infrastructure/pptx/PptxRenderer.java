package com.devpbara.infrastructure.pptx;

import com.devpbara.infrastructure.image.PageImage;
import java.util.function.Consumer;

/** PPTX → 슬라이드 이미지 변환 (T1-12). 구현 라이브러리를 Service에서 숨긴다. */
public interface PptxRenderer {

    /**
     * 각 슬라이드를 이미지로 렌더링해 순서대로 consumer에 넘긴다.
     *
     * @param targetWidth 렌더링 이미지 가로 픽셀 (세로는 슬라이드 비율대로)
     * @throws PptxRenderException 열 수 없는 파일, 슬라이드 수 초과 등
     */
    void render(byte[] pptx, int targetWidth, int maxSlides, Consumer<PageImage> consumer);

    /** 파일 내용이 PPTX(OOXML 프레젠테이션)인지. */
    boolean isPptx(byte[] content);
}
