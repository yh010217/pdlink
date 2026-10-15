package com.devpbara.intellij.mapping;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.DevpbaraListener;
import com.intellij.openapi.Disposable;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.application.ReadAction;
import com.intellij.openapi.command.WriteCommandAction;
import com.intellij.openapi.components.Service;
import com.intellij.openapi.editor.Document;
import com.intellij.openapi.editor.EditorFactory;
import com.intellij.openapi.editor.event.DocumentEvent;
import com.intellij.openapi.editor.event.DocumentListener;
import com.intellij.openapi.fileEditor.FileDocumentManager;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.vfs.*;
import com.intellij.openapi.vfs.newvfs.BulkFileListener;
import com.intellij.openapi.vfs.newvfs.events.VFileEvent;
import com.intellij.util.Alarm;
import org.jetbrains.annotations.NotNull;
import java.io.IOException;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

/** Project index, refreshed in a pooled read action. Code Vision never performs filesystem/network work. */
@Service(Service.Level.PROJECT)
public final class MappingService implements Disposable {
    public record Entry(VirtualFile file, String language, String text, MappingFile.Parsed parsed) {}
    public record Resolved(Entry entry, MappingFile.Link link, String status, Integer line) {
        @Override public String toString() { return link.spec() + " · " + Objects.toString(link.symbol(), link.file()) + (status.equals("OK") ? "" : " · ⚠ " + MappingFile.message(status)); }
    }
    public record Snapshot(List<Entry> entries, List<Resolved> links) {}
    private final Project project;
    private final Alarm alarm = new Alarm(Alarm.ThreadToUse.POOLED_THREAD, this);
    private final List<Runnable> listeners = new CopyOnWriteArrayList<>();
    private volatile Snapshot snapshot = new Snapshot(List.of(), List.of());
    private long revision;

    public MappingService(Project project) {
        this.project = project;
        ApplicationManager.getApplication().getMessageBus().connect(this).subscribe(VirtualFileManager.VFS_CHANGES, new BulkFileListener() {
            @Override public void after(@NotNull List<? extends VFileEvent> events) {
                if (events.stream().anyMatch(e -> relevant(e.getPath()))) refresh();
            }
        });
        EditorFactory.getInstance().getEventMulticaster().addDocumentListener(new DocumentListener() {
            @Override public void documentChanged(@NotNull DocumentEvent event) {
                VirtualFile file = FileDocumentManager.getInstance().getFile(event.getDocument());
                if (file != null && relevant(file.getPath())) refresh();
            }
        }, this);
        ApplicationManager.getApplication().getMessageBus().connect(this).subscribe(DevpbaraListener.TOPIC, (DevpbaraListener) ignored -> refresh());
        refresh();
    }
    public static MappingService get(Project project) { return project.getService(MappingService.class); }
    public Snapshot snapshot() { return snapshot; }
    public void listen(Runnable runnable, Disposable parent) { listeners.add(runnable); com.intellij.openapi.util.Disposer.register(parent, () -> listeners.remove(runnable)); }
    public synchronized void refresh() {
        if (project.isDisposed()) return;
        long expected = ++revision;
        alarm.cancelAllRequests();
        alarm.addRequest(() -> {
            Snapshot next = ReadAction.compute(this::load);
            ApplicationManager.getApplication().invokeLater(() -> {
                synchronized (this) { if (project.isDisposed() || expected != revision) return; snapshot = next; }
                listeners.forEach(Runnable::run);
                com.intellij.codeInsight.daemon.DaemonCodeAnalyzer.getInstance(project).restart();
            });
        }, 300);
    }
    private boolean relevant(String path) {
        String base = project.getBasePath();
        return base != null && path.startsWith(base + "/") && (path.contains("/.devpbara/") || MappingFile.sourceLanguage(path) != null);
    }
    public VirtualFile root() { return project.getBasePath() == null ? null : LocalFileSystem.getInstance().findFileByPath(project.getBasePath()); }
    public String relative(VirtualFile file) { VirtualFile root = root(); return root == null ? null : VfsUtilCore.getRelativePath(file, root, '/'); }
    public static String text(VirtualFile file) throws IOException {
        Document document = FileDocumentManager.getInstance().getCachedDocument(file);
        return document == null ? VfsUtilCore.loadText(file) : document.getText();
    }
    private Snapshot load() {
        VirtualFile root = root(), dir = root == null ? null : root.findChild(".devpbara");
        if (dir == null || !dir.isDirectory()) return new Snapshot(List.of(), List.of());
        List<Entry> entries = new ArrayList<>(); List<Resolved> links = new ArrayList<>();
        Map<String, List<MappingSyntax.Declaration>> declarations = new HashMap<>();
        VirtualFile[] files = dir.getChildren(); Arrays.sort(files, Comparator.comparing(VirtualFile::getName));
        for (VirtualFile file : files) {
            String language = MappingFile.language(file.getName());
            if (file.isDirectory() || language == null) continue;
            Entry entry;
            try { String content = text(file); entry = new Entry(file, language, content, MappingFile.parse(content)); }
            catch (IOException e) { entry = new Entry(file, language, "", new MappingFile.Parsed(List.of(), List.of(), e.getMessage())); }
            entries.add(entry);
            for (MappingFile.Link link : entry.parsed.links()) {
                if (!MappingFile.allows(language, link.file())) { links.add(new Resolved(entry, link, "LANGUAGE_MISMATCH", null)); continue; }
                VirtualFile source = root.findFileByRelativePath(link.file());
                if (source == null || source.isDirectory()) { links.add(new Resolved(entry, link, "FILE_NOT_FOUND", null)); continue; }
                try {
                    String key = language + "\n" + link.file();
                    List<MappingSyntax.Declaration> ds = declarations.get(key);
                    if (ds == null) { ds = MappingSyntax.list(language, text(source)); declarations.put(key, ds); }
                    var result = MappingSyntax.resolve(language, ds, link.symbol());
                    links.add(new Resolved(entry, link, result.status(), result.line()));
                } catch (IOException e) { links.add(new Resolved(entry, link, "FILE_NOT_FOUND", null)); }
            }
        }
        return new Snapshot(List.copyOf(entries), List.copyOf(links));
    }
    public List<Resolved> forFile(VirtualFile file, String content) {
        String path = relative(file);
        if (path == null) return List.of();
        List<Resolved> result = new ArrayList<>(); Map<String, List<MappingSyntax.Declaration>> cache = new HashMap<>();
        for (Resolved ref : snapshot.links) if (ref.link.file().equals(path)) {
            String language = ref.entry.language;
            if (!MappingFile.allows(language, path)) continue;
            var declarations = cache.computeIfAbsent(language, lang -> MappingSyntax.list(lang, content));
            var resolution = MappingSyntax.resolve(language, declarations, ref.link.symbol());
            result.add(new Resolved(ref.entry, ref.link, resolution.status(), resolution.line()));
        }
        return result;
    }
    /** EDT only. Editor document changes are undoable; unknown JSON properties survive. */
    public void write(String filename, MappingFile.Link link, boolean remove) {
        try {
            WriteCommandAction.runWriteCommandAction(project, "DEV-P-BARA 연결 변경", null, () -> {
                try {
                    VirtualFile root = root(); if (root == null) throw new IOException("프로젝트 루트를 찾지 못했습니다.");
                    VirtualFile dir = root.findChild(".devpbara");
                    if (dir == null) { if (remove) throw new IOException("매핑 파일이 없습니다."); dir = root.createChildDirectory(this, ".devpbara"); }
                    VirtualFile file = dir.findChild(filename);
                    if (file == null) { if (remove) throw new IOException("매핑 파일이 없습니다."); file = dir.createChildData(this, filename); VfsUtil.saveText(file, "{\"version\":1,\"links\":[]}\n"); }
                    Document document = FileDocumentManager.getInstance().getDocument(file);
                    if (document == null) throw new IOException("매핑 파일을 편집할 수 없습니다.");
                    String next = MappingFile.edit(document.getText(), link, remove);
                    document.setText(next);
                    FileDocumentManager.getInstance().saveDocument(document);
                } catch (IOException e) { throw new IllegalStateException(e.getMessage(), e); }
            });
            refresh();
        } catch (RuntimeException e) { com.intellij.openapi.ui.Messages.showErrorDialog(project, e.getMessage(), Devpbara.NAME); }
    }
    @Override public void dispose() { synchronized (this) { revision++; } listeners.clear(); }
}
