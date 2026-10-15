package com.devpbara.intellij.vision;

import com.devpbara.intellij.DevpbaraIcons;
import com.devpbara.intellij.api.*;
import com.devpbara.intellij.mapping.*;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.codeInsight.codeVision.*;
import com.intellij.codeInsight.codeVision.ui.model.ClickableTextCodeVisionEntry;
import com.intellij.codeInsight.hints.codeVision.DaemonBoundCodeVisionProvider;
import com.intellij.openapi.editor.Editor;
import com.intellij.openapi.util.TextRange;
import com.intellij.psi.PsiFile;
import kotlin.Pair;
import kotlin.Unit;
import java.util.*;

public final class MappingCodeVisionProvider implements DaemonBoundCodeVisionProvider {
    @Override public String getId() { return "devpbara.mapping"; }
    @Override public String getName() { return "DEV-P-BARA 매핑"; }
    @Override public CodeVisionAnchorKind getDefaultAnchor() { return CodeVisionAnchorKind.Top; }
    @Override public List<CodeVisionRelativeOrdering> getRelativeOrderings() { return List.of(); }
    @Override public List<Pair<TextRange, CodeVisionEntry>> computeForEditor(Editor editor, PsiFile file) {
        if (!DevpbaraSettings.getInstance().codeVisionEnabled() || editor.getProject() == null || file.getVirtualFile() == null || editor.getDocument().getLineCount() > 20_000) return List.of();
        var refs = MappingService.get(editor.getProject()).forFile(file.getVirtualFile(), editor.getDocument().getText());
        Map<Integer, List<MappingService.Resolved>> groups = new TreeMap<>();
        for (var ref : refs) if (ref.status().equals("OK")) groups.computeIfAbsent(ref.line(), n -> new ArrayList<>()).add(ref);
        List<Pair<TextRange, CodeVisionEntry>> result = new ArrayList<>();
        for (var group : groups.entrySet()) {
            var links = List.copyOf(group.getValue());
            String id = links.getFirst().link().spec();
            SpecLookup lookup = SpecCache.getInstance().peek(id);
            String text = id;
            if (lookup instanceof SpecLookup.Found found) text += " · " + found.spec().name + (found.spec().deleted ? " (삭제됨)" : "");
            else text += lookup instanceof SpecLookup.Unauthorized ? " · 로그인 필요" : lookup instanceof SpecLookup.NotFound ? " · 없는 스펙" : lookup instanceof SpecLookup.Failed ? " · 조회 실패" : " · 불러오는 중…";
            long count = links.stream().map(r -> r.link().spec()).distinct().count();
            if (count > 1) text += " 외 " + (count - 1);
            int line = Math.min(group.getKey() - 1, editor.getDocument().getLineCount() - 1);
            int start = editor.getDocument().getLineStartOffset(line), end = editor.getDocument().getLineEndOffset(line);
            CodeVisionEntry entry = new ClickableTextCodeVisionEntry(text, getId(), (event, ed) -> {
                if (ed.getProject() != null) MappingActions.choose(ed.getProject(), links);
                return Unit.INSTANCE;
            }, DevpbaraIcons.SPEC, text, "매핑된 기획서 목록 / 연결 삭제", List.of());
            result.add(new Pair<>(new TextRange(start, end), entry));
        }
        return result;
    }
}
