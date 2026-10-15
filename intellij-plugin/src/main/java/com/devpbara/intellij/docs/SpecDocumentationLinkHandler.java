package com.devpbara.intellij.docs;

import com.devpbara.intellij.panel.SpecPanelService;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.platform.backend.documentation.DocumentationLinkHandler;
import com.intellij.platform.backend.documentation.DocumentationTarget;
import com.intellij.platform.backend.documentation.LinkResolveResult;

/** 호버 문서의 [패널에서 보기] 링크 → 스펙 Tool Window. http 링크는 플랫폼이 브라우저로 연다. */
public final class SpecDocumentationLinkHandler implements DocumentationLinkHandler {

    @Override
    public LinkResolveResult resolveLink(DocumentationTarget target, String url) {
        if (!(target instanceof SpecDocumentationTarget spec) || !url.startsWith(SpecDocumentationTarget.OPEN_PANEL_LINK)) {
            return null;
        }
        String specId = url.substring(SpecDocumentationTarget.OPEN_PANEL_LINK.length());
        ApplicationManager.getApplication().invokeLater(() -> {
            if (!spec.project().isDisposed()) {
                SpecPanelService.getInstance(spec.project()).open(specId);
            }
        });
        return null;
    }
}
