package com.devpbara.document.service;

/** 업로드된 파일 (웹 계층의 MultipartFile을 Service에 노출하지 않기 위한 값). */
public record UploadedFile(String originalName, byte[] content) {
}
