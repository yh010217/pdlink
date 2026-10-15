package com.devpbara.file.controller;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.file.service.FileUrlSigner;
import com.devpbara.infrastructure.storage.FileStorage;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 서명된 URL로 파일 제공. 로그인 검사 대신 서명 검사 (SecurityConfig에서 공개 경로). */
@RestController
@RequiredArgsConstructor
public class FileController {

    private final FileStorage fileStorage;
    private final FileUrlSigner fileUrlSigner;

    @GetMapping("/api/files/**")
    public ResponseEntity<InputStreamResource> download(HttpServletRequest request,
                                                        @RequestParam long exp,
                                                        @RequestParam String sig) {
        String key = URLDecoder.decode(
                request.getRequestURI().substring(request.getContextPath().length() + FileUrlSigner.PATH_PREFIX.length()),
                StandardCharsets.UTF_8);
        if (!fileUrlSigner.verify(key, exp, sig)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "파일 URL이 만료됐거나 올바르지 않습니다.");
        }
        if (!fileStorage.exists(key)) {
            throw new BusinessException(ErrorCode.FILE_NOT_FOUND, "파일이 없습니다.");
        }
        MediaType mediaType = MediaTypeFactory.getMediaType(key).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(mediaType)
                // 페이지 이미지는 교체되지 않음(C-10) → URL 유효 기간 동안 브라우저 캐시
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .body(new InputStreamResource(fileStorage.load(key)));
    }
}
