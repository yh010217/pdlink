package com.devpbara.intellij.vision;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.DevpbaraIcons;
import com.devpbara.intellij.api.SpecCache;
import com.devpbara.intellij.api.SpecDetail;
import com.devpbara.intellij.api.SpecLookup;
import com.devpbara.intellij.auth.AuthStore;
import com.devpbara.intellij.auth.LoginFlow;
import com.devpbara.intellij.panel.SpecPanelService;
import com.devpbara.intellij.parser.SpecCommentParser;
import com.devpbara.intellij.parser.SpecReference;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.codeInsight.codeVision.CodeVisionAnchorKind;
import com.intellij.codeInsight.codeVision.CodeVisionEntry;
import com.intellij.codeInsight.codeVision.CodeVisionRelativeOrdering;
import com.intellij.codeInsight.codeVision.ui.model.ClickableTextCodeVisionEntry;
import com.intellij.codeInsight.hints.codeVision.DaemonBoundCodeVisionProvider;
import com.intellij.openapi.editor.Editor;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.TextRange;
import com.intellij.psi.PsiFile;
import java.awt.event.MouseEvent;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;
import kotlin.Pair;
import kotlin.Unit;

/**
 * {@code @spec} 주석 줄 위에 {@code SPEC-104 · 이름} 표시 (T4-04, VS Code CodeLens 대응). 클릭 → 스펙 Tool Window.
 * 데몬(백그라운드 읽기 작업)에서 호출되므로 네트워크를 기다리지 않고 캐시만 본다 — 결과가 도착하면 캐시가 다시 계산시킨다.
 */
public final class SpecCodeVisionProvider implements DaemonBoundCodeVisionProvider {

    public static final String ID = "devpbara.spec";
    /** 너무 큰 파일은 건너뜀 (성능) */
    private static final int MAX_LINES = 20_000;

    @Override
    public String getId() {
        return ID;
    }

    @Override
    public String getName() {
        return "DEV-P-BARA 스펙";
    }

    @Override
    public List<CodeVisionRelativeOrdering> getRelativeOrderings() {
        return List.of();
    }

    @Override
    public CodeVisionAnchorKind getDefaultAnchor() {
        return CodeVisionAnchorKind.Top;
    }

    @Override
    public List<Pair<TextRange, CodeVisionEntry>> computeForEditor(Editor editor, PsiFile file) {
        if (!DevpbaraSettings.getInstance().codeVisionEnabled() || editor.getDocument().getLineCount() > MAX_LINES) {
            return List.of();
        }
        List<SpecReference> refs = SpecCommentParser.findInText(editor.getDocument().getImmutableCharSequence());
        if (refs.isEmpty()) {
            return List.of();
        }
        SpecCache cache = SpecCache.getInstance();
        List<Pair<TextRange, CodeVisionEntry>> result = new ArrayList<>(refs.size());
        for (SpecReference ref : refs) {
            CodeVisionEntry entry = toEntry(ref.specId(), cache.peek(ref.specId()));
            result.add(new Pair<>(new TextRange(ref.start(), ref.end()), entry));
        }
        return result;
    }

    private CodeVisionEntry toEntry(String specId, SpecLookup lookup) {
        if (lookup == null) {
            return entry(specId + " · 불러오는 중…", null, project -> SpecPanelService.getInstance(project).open(specId));
        }
        return switch (lookup) {
            case SpecLookup.Found found -> {
                SpecDetail spec = found.spec();
                String text = spec.specId + " · " + spec.name + (spec.deleted ? " (삭제됨)" : "");
                String tooltip = spec.document == null ? null
                        : spec.document.title + " · " + spec.document.pageNumber + "페이지 — 클릭하면 기획서 패널";
                yield entry(text, tooltip, project -> SpecPanelService.getInstance(project).open(spec.specId));
            }
            case SpecLookup.Unauthorized ignored ->
                    entry(specId + " — 로그인 필요", "DEV-P-BARA 로그인", project -> {
                        // 하이라이팅이 꺼져 있으면 로그인 전의 항목이 남을 수 있다.
                        if (AuthStore.getInstance().isLoggedInCached()) {
                            SpecPanelService.getInstance(project).open(specId);
                            Devpbara.refreshAll(false);
                            return;
                        }
                        LoginFlow.login(project);
                    });
            case SpecLookup.NotFound ignored -> entry(specId + " — 없는 스펙", null, project -> { });
            case SpecLookup.Failed failed ->
                    entry(specId + " — 조회 실패", failed.message() + " (클릭: 다시 시도)", project -> Devpbara.refreshAll(false));
        };
    }

    private CodeVisionEntry entry(String text, String tooltip, Consumer<Project> onClick) {
        return new ClickableTextCodeVisionEntry(
                text,
                ID,
                (MouseEvent event, Editor editor) -> {
                    Project project = editor.getProject();
                    if (project != null) {
                        onClick.accept(project);
                    }
                    return Unit.INSTANCE;
                },
                DevpbaraIcons.SPEC,
                text,
                tooltip == null ? text : tooltip,
                List.of());
    }
}
