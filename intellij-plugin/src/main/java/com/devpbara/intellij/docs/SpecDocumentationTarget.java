package com.devpbara.intellij.docs;

import com.devpbara.intellij.DevpbaraIcons;
import com.devpbara.intellij.api.SpecCache;
import com.devpbara.intellij.api.SpecDetail;
import com.devpbara.intellij.api.SpecLookup;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.lang.documentation.DocumentationMarkup;
import com.intellij.model.Pointer;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.text.StringUtil;
import com.intellij.platform.backend.documentation.DocumentationResult;
import com.intellij.platform.backend.documentation.DocumentationTarget;
import com.intellij.platform.backend.presentation.TargetPresentation;
import java.awt.Image;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * 스펙 하나의 문서 (호버 / Ctrl+Q): 이름, 설명, 문서 제목·페이지, 페이지 이미지, [패널에서 보기] [웹에서 열기].
 */
public final class SpecDocumentationTarget implements DocumentationTarget {

    /** 문서 안 링크 — {@link SpecDocumentationLinkHandler}가 스펙 Tool Window로 연다 */
    static final String OPEN_PANEL_LINK = "devpbara-open:";
    private static final String IMAGE_KEY = "devpbara-page-image";
    private static final int IMAGE_WIDTH = 420;
    private static final long LOOKUP_TIMEOUT_SECONDS = 15;

    private final Project project;
    private final String specId;

    public SpecDocumentationTarget(Project project, String specId) {
        this.project = project;
        this.specId = specId;
    }

    Project project() {
        return project;
    }

    String specId() {
        return specId;
    }

    @Override
    public Pointer<? extends DocumentationTarget> createPointer() {
        return Pointer.hardPointer(this);
    }

    @Override
    public TargetPresentation computePresentation() {
        return TargetPresentation.builder(specId).icon(DevpbaraIcons.SPEC).presentation();
    }

    @Override
    public String computeDocumentationHint() {
        SpecLookup cached = SpecCache.getInstance().peek(specId);
        if (cached instanceof SpecLookup.Found found) {
            return StringUtil.escapeXmlEntities(specId + " · " + found.spec().name);
        }
        return StringUtil.escapeXmlEntities(specId);
    }

    @Override
    public DocumentationResult computeDocumentation() {
        // 네트워크를 기다리므로 비동기 문서 (플랫폼이 백그라운드에서 호출)
        return DocumentationResult.asyncDocumentation(this::loadDocumentation);
    }

    private DocumentationResult.Documentation loadDocumentation() {
        SpecLookup lookup;
        try {
            lookup = SpecCache.getInstance().get(specId).get(LOOKUP_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return DocumentationResult.documentation(message("조회가 취소되었습니다."));
        } catch (ExecutionException | TimeoutException e) {
            return DocumentationResult.documentation(message("조회 실패: 응답 없음"));
        }

        return switch (lookup) {
            case SpecLookup.Found found -> specDocumentation(found.spec());
            case SpecLookup.Unauthorized ignored ->
                    DocumentationResult.documentation(message("로그인이 필요합니다. Tools › DEV-P-BARA › 로그인"));
            case SpecLookup.NotFound ignored -> DocumentationResult.documentation(message("없는 스펙입니다."));
            case SpecLookup.Failed failed -> DocumentationResult.documentation(
                    message("조회 실패: " + failed.message() + " — Tools › DEV-P-BARA › 스펙 정보 새로고침"));
        };
    }

    private DocumentationResult.Documentation specDocumentation(SpecDetail spec) {
        StringBuilder html = new StringBuilder();
        html.append(DocumentationMarkup.DEFINITION_START)
                .append("<b>").append(escape(spec.specId)).append("</b> · ").append(escape(spec.name));
        if (spec.deleted) {
            html.append(" — ⚠ 삭제된 스펙");
        }
        html.append(DocumentationMarkup.DEFINITION_END);

        html.append(DocumentationMarkup.CONTENT_START);
        if (spec.description != null && !spec.description.isBlank()) {
            html.append("<p>").append(escape(spec.description).replace("\n", "<br>")).append("</p>");
        }
        if (spec.document != null) {
            html.append("<p>").append(DocumentationMarkup.GRAYED_START)
                    .append(escape(spec.document.title)).append(" · ")
                    .append(spec.document.pageNumber).append('/').append(spec.document.totalPages).append("페이지")
                    .append(DocumentationMarkup.GRAYED_END).append("</p>");
        }

        Map<String, Image> images = Map.of();
        if (DevpbaraSettings.getInstance().hoverShowImage() && spec.document != null && spec.document.pageImageUrl != null) {
            PageImageLoader.Scaled image = PageImageLoader.load(spec.document.pageImageUrl, IMAGE_WIDTH);
            if (image != null) {
                images = Map.of(IMAGE_KEY, image.image());
                html.append("<p><img src=\"").append(IMAGE_KEY).append("\" width=\"").append(image.width())
                        .append("\" height=\"").append(image.height()).append("\"></p>");
            }
        }

        html.append("<p><a href=\"").append(OPEN_PANEL_LINK).append(escape(spec.specId)).append("\">패널에서 보기</a>");
        if (spec.viewerUrl != null) {
            html.append(" · <a href=\"").append(escape(spec.viewerUrl)).append("\">웹에서 열기</a>");
        }
        html.append("</p>");
        html.append(DocumentationMarkup.CONTENT_END);

        DocumentationResult.Documentation result = DocumentationResult.documentation(html.toString());
        if (!images.isEmpty()) {
            result = result.images(images);
        }
        if (spec.viewerUrl != null) {
            result = result.externalUrl(spec.viewerUrl);
        }
        return result;
    }

    private String message(String text) {
        return DocumentationMarkup.DEFINITION_START + "<b>" + escape(specId) + "</b>" + DocumentationMarkup.DEFINITION_END
                + DocumentationMarkup.CONTENT_START + escape(text) + DocumentationMarkup.CONTENT_END;
    }

    private static String escape(String text) {
        return text == null ? "" : StringUtil.escapeXmlEntities(text);
    }
}
