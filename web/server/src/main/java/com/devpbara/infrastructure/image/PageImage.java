package com.devpbara.infrastructure.image;

/**
 * 저장할 페이지 이미지 1장.
 *
 * @param extension 저장 확장자 (png, jpg, gif, webp)
 */
public record PageImage(byte[] content, String extension, int width, int height, String searchText) {
    public PageImage(byte[] content, String extension, int width, int height) {
        this(content, extension, width, height, null);
    }
}
