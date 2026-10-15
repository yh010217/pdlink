package com.devpbara.document.service;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 업로드 처리 설정 ({@code devpbara.upload.*}). 파일 용량 상한은 spring.servlet.multipart.
 *
 * @param maxPdfPages      PDF/PPTX 1개당 최대 페이지(슬라이드) 수
 * @param pdfRenderDpi     PDF → 이미지 렌더링 해상도
 * @param slideRenderWidth PPTX 슬라이드 렌더링 가로 픽셀
 * @param maxImagePixels   이미지 1장 최대 화소 수 (가로*세로)
 */
@Validated
@ConfigurationProperties("devpbara.upload")
public record UploadProperties(
        @Min(1) int maxPdfPages,
        @Min(36) int pdfRenderDpi,
        @Min(320) int slideRenderWidth,
        @Min(1) long maxImagePixels) {
}
