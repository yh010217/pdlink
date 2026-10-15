package com.devpbara.intellij.api;

/**
 * {@code GET /api/specs/{specId}} 계약 응답 (tasks/step1/00-overview.md, C-04). Gson이 채운다.
 */
public final class SpecDetail {

    public String specId;
    public String name;
    /** 없으면 null */
    public String description;
    public DocumentInfo document;
    public Position position;
    public String viewerUrl;
    public boolean deleted;

    public static final class DocumentInfo {
        public String docId;
        public String title;
        public int pageNumber;
        public int totalPages;
        /** 서명된 URL — 헤더 없이 접근 가능, 1~2시간 후 만료 */
        public String pageImageUrl;
    }

    public static final class Position {
        public double x1;
        public double y1;
        public double x2;
        public double y2;
    }
}
