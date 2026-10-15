package com.devpbara.intellij.mapping;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.api.*;
import com.devpbara.intellij.auth.LoginFlow;
import com.devpbara.intellij.panel.SpecPanelService;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.editor.Editor;
import com.intellij.openapi.fileEditor.*;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.ui.*;
import com.intellij.openapi.ui.popup.JBPopupFactory;
import com.intellij.openapi.vfs.VirtualFile;
import java.util.*;

/** Shared actions for Code Vision and the mapping tree. All UI methods run on EDT. */
public final class MappingActions {
    private MappingActions() {}
    private record Choice(String label, MappingService.Resolved ref) { @Override public String toString() { return label; } }

    public static void choose(Project project, List<MappingService.Resolved> refs) {
        List<Choice> choices = refs.stream().map(ref -> {
            SpecLookup lookup = SpecCache.getInstance().peek(ref.link().spec());
            String label = ref.link().spec();
            if (lookup instanceof SpecLookup.Found found) label += " · " + found.spec().name + (found.spec().deleted ? " (삭제됨)" : "");
            else if (lookup instanceof SpecLookup.Unauthorized) label += " · 로그인 필요";
            else if (lookup instanceof SpecLookup.NotFound) label += " · 없는 스펙";
            else if (lookup instanceof SpecLookup.Failed) label += " · 조회 실패";
            else label += " · 불러오는 중…";
            if (ref.link().note() != null) label += " — " + ref.link().note();
            return new Choice(label, ref);
        }).toList();
        JBPopupFactory.getInstance().createPopupChooserBuilder(choices).setTitle("연결된 기획서")
                .setItemChosenCallback(choice -> JBPopupFactory.getInstance().createPopupChooserBuilder(List.of("패널에서 보기", "연결 삭제"))
                        .setItemChosenCallback(action -> {
                            if (action.equals("연결 삭제")) remove(project, choice.ref);
                            else if (SpecCache.getInstance().peek(choice.ref.link().spec()) instanceof SpecLookup.Unauthorized) LoginFlow.login(project);
                            else SpecPanelService.getInstance(project).open(choice.ref.link().spec());
                        }).createPopup().showCenteredInCurrentWindow(project))
                .createPopup().showCenteredInCurrentWindow(project);
    }

    public static void navigate(Project project, MappingService.Resolved ref) {
        MappingService service = MappingService.get(project);
        VirtualFile root = service.root(), file = root == null ? null : root.findFileByRelativePath(ref.link().file());
        if (file != null && !file.isDirectory() && MappingFile.allows(ref.entry().language(), file.getPath())) {
            try {
                var resolution = MappingSyntax.resolve(ref.entry().language(), MappingSyntax.list(ref.entry().language(), MappingService.text(file)), ref.link().symbol());
                if (resolution.status().equals("OK")) {
                    new OpenFileDescriptor(project, file, resolution.line() - 1, 0).navigate(true);
                    return;
                }
            } catch (java.io.IOException ignored) { }
        }
        new OpenFileDescriptor(project, ref.entry().file()).navigate(true);
    }

    public static void remove(Project project, MappingService.Resolved ref) {
        MappingService.get(project).write(ref.entry().file().getName(), ref.link(), true);
    }

    public static void add(Project project, Editor editor) {
        if (editor == null) { Messages.showInfoMessage(project, "연결할 코드 파일을 먼저 여세요.", Devpbara.NAME); return; }
        VirtualFile source = FileDocumentManager.getInstance().getFile(editor.getDocument());
        MappingService service = MappingService.get(project);
        String path = source == null ? null : service.relative(source);
        String language = source == null ? null : MappingFile.sourceLanguage(source.getPath());
        if (path == null || language == null) { Messages.showInfoMessage(project, "프로젝트의 Java / JS / TS / Python 파일에서 실행하세요.", Devpbara.NAME); return; }
        List<MappingSyntax.Declaration> declarations = MappingSyntax.list(language, editor.getDocument().getText());
        List<String> labels = new ArrayList<>(declarations.stream().map(d -> d.symbol() + " · " + d.line() + "줄").toList());
        labels.add("파일 전체");
        int cursor = editor.getDocument().getLineNumber(editor.getCaretModel().getOffset()) + 1, nearest = 0;
        for (int i = 0; i < declarations.size(); i++) if (declarations.get(i).line() <= cursor) nearest = i;
        int selected = Messages.showChooseDialog(project, "연결할 선언", Devpbara.NAME, null, labels.toArray(String[]::new), labels.get(nearest));
        if (selected < 0) return;
        String symbol = selected == declarations.size() ? null : MappingSyntax.forMapping(language, declarations, declarations.get(selected));
        String spec = Messages.showInputDialog(project, "연결할 SPEC ID (SPEC-숫자)", Devpbara.NAME, null, "", new InputValidator() {
            @Override public boolean checkInput(String value) { return value.trim().matches("SPEC-\\d+"); }
            @Override public boolean canClose(String value) { return checkInput(value); }
        });
        if (spec == null) return;
        String note = Messages.showInputDialog(project, "개발자 메모 (선택)", Devpbara.NAME, null);
        if (note == null) return;
        List<String> names = new ArrayList<>(); names.add(language + ".json");
        service.snapshot().entries().stream().filter(e -> e.language().equals(language)).map(e -> e.file().getName()).filter(n -> !names.contains(n)).forEach(names::add);
        int chosen = names.size() == 1 ? 0 : Messages.showChooseDialog(project, "저장할 매핑 파일", Devpbara.NAME, null, names.toArray(String[]::new), names.getFirst());
        if (chosen < 0) return;
        String filename = names.get(chosen), id = spec.trim();
        SpecCache.getInstance().get(id).thenAccept(result -> ApplicationManager.getApplication().invokeLater(() -> {
            if (project.isDisposed()) return;
            if (result instanceof SpecLookup.Found found) {
                int yes = Messages.showYesNoDialog(project, id + " · " + found.spec().name + (found.spec().deleted ? " (삭제된 스펙)" : "") + "\n연결할까요?", Devpbara.NAME, null);
                if (yes == Messages.YES) service.write(filename, new MappingFile.Link(id, path, symbol, note.trim(), 0), false);
            } else if (result instanceof SpecLookup.Unauthorized) LoginFlow.login(project);
            else Messages.showErrorDialog(project, result instanceof SpecLookup.Failed failed ? failed.message() : "없는 스펙입니다.", Devpbara.NAME);
        }));
    }
}
