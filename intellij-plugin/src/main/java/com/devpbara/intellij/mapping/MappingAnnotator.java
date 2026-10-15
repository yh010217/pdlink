package com.devpbara.intellij.mapping;

import com.intellij.lang.annotation.*;
import com.intellij.openapi.util.TextRange;
import com.intellij.psi.*;
import org.jetbrains.annotations.NotNull;
import java.util.regex.*;

/** Warnings on mapping entries, available without language-specific PSI. */
public final class MappingAnnotator implements Annotator {
    @Override public void annotate(@NotNull PsiElement element, @NotNull AnnotationHolder holder) {
        if (!(element instanceof PsiFile file) || file.getVirtualFile() == null) return;
        var service = MappingService.get(file.getProject());
        for (var entry : service.snapshot().entries()) if (entry.file().equals(file.getVirtualFile())) {
            if (entry.parsed().error() != null) warn(holder, file.getText(), -1, entry.parsed().error());
            for (var issue : entry.parsed().issues()) warn(holder, file.getText(), issue.index(), issue.message());
            for (var ref : service.snapshot().links()) if (ref.entry() == entry && !ref.status().equals("OK"))
                warn(holder, file.getText(), ref.link().index(), ref.link().spec() + ": " + MappingFile.message(ref.status()));
        }
    }
    private void warn(AnnotationHolder holder, String text, int index, String message) {
        Matcher matcher = Pattern.compile("\"spec\"\\s*:").matcher(text);
        int start = 0;
        for (int i = 0; i <= index; i++) if (matcher.find()) start = matcher.start();
        holder.newAnnotation(HighlightSeverity.WARNING, message).range(new TextRange(start, Math.min(text.length(), start + 1))).create();
    }
}
