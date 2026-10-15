package com.devpbara.gitlab.domain;

import java.util.Locale;
import java.util.Set;

/** 스캔할 가치가 있는 파일인지 (바이너리·생성물 제외). */
public final class ScannableFile {

    private static final Set<String> BINARY_EXTENSIONS = Set.of(
            "png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "svgz", "psd",
            "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "hwp",
            "zip", "gz", "tgz", "7z", "rar", "jar", "war", "ear", "class",
            "exe", "dll", "so", "dylib", "bin", "o", "a", "lib",
            "woff", "woff2", "ttf", "otf", "eot",
            "mp3", "mp4", "mov", "avi", "wav", "webm",
            "db", "sqlite", "lock");

    private ScannableFile() {
    }

    public static boolean byPath(String path) {
        if (path == null || path.isBlank()) {
            return false;
        }
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.contains("node_modules/") || lower.endsWith(".min.js")) {
            return false;
        }
        int dot = lower.lastIndexOf('.');
        int slash = lower.lastIndexOf('/');
        return dot <= slash || !BINARY_EXTENSIONS.contains(lower.substring(dot + 1));
    }

    /** 앞부분에 NUL 바이트가 있으면 바이너리로 본다 */
    public static boolean looksBinary(byte[] content) {
        int limit = Math.min(content.length, 8000);
        for (int i = 0; i < limit; i++) {
            if (content[i] == 0) {
                return true;
            }
        }
        return false;
    }
}
