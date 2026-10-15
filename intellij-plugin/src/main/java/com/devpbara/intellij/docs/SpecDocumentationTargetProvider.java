package com.devpbara.intellij.docs;

import com.devpbara.intellij.parser.SpecCommentParser;
import com.devpbara.intellij.parser.SpecReference;
import com.intellij.platform.backend.documentation.DocumentationTarget;
import com.intellij.platform.backend.documentation.DocumentationTargetProvider;
import com.intellij.psi.PsiFile;
import java.util.List;

/**
 * 커서/마우스 위치가 {@code @spec} 주석이면 스펙 문서를 보여준다 (T4-04, VS Code 호버 대응).
 * 언어와 무관하게 파일 텍스트만 본다 (C-26: 전 JetBrains IDE).
 */
public final class SpecDocumentationTargetProvider implements DocumentationTargetProvider {

    @Override
    public List<? extends DocumentationTarget> documentationTargets(PsiFile file, int offset) {
        CharSequence text = file.getViewProvider().getContents();
        SpecReference ref = SpecCommentParser.findAt(text, offset);
        if (ref == null) {
            return List.of();
        }
        return List.of(new SpecDocumentationTarget(file.getProject(), ref.specId()));
    }
}
