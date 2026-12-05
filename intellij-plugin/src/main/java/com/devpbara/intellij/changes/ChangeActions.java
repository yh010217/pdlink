package com.devpbara.intellij.changes;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.execution.ExecutionException;
import com.intellij.execution.configurations.GeneralCommandLine;
import com.intellij.execution.process.CapturingProcessHandler;
import com.intellij.ide.BrowserUtil;
import com.intellij.ide.impl.TrustedProjects;
import com.intellij.notification.NotificationGroupManager;
import com.intellij.notification.NotificationType;
import com.intellij.openapi.actionSystem.ActionUpdateThread;
import com.intellij.openapi.actionSystem.AnActionEvent;
import com.intellij.openapi.fileEditor.FileDocumentManager;
import com.intellij.openapi.fileEditor.FileEditorManager;
import com.intellij.openapi.progress.ProgressIndicator;
import com.intellij.openapi.progress.Task;
import com.intellij.openapi.project.DumbAwareAction;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.ui.Messages;
import com.intellij.openapi.vcs.ProjectLevelVcsManager;
import com.intellij.openapi.vfs.LocalFileSystem;
import com.intellij.openapi.vfs.VirtualFile;
import com.intellij.testFramework.LightVirtualFile;
import com.intellij.vcs.log.VcsLogDataKeys;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.function.Consumer;
import org.jetbrains.annotations.NotNull;

public final class ChangeActions {

    private record LocalChange(Path root, String sha, String label) {
    }

    private record Lookup(List<LocalChange> changes, int skipped) {
    }

    private ChangeActions() {
    }

    public static final class LinkCommit extends DumbAwareAction {
        @Override public @NotNull ActionUpdateThread getActionUpdateThread() {
            return ActionUpdateThread.BGT;
        }

        @Override public void update(@NotNull AnActionEvent e) {
            var selection = e.getData(VcsLogDataKeys.VCS_LOG_COMMIT_SELECTION);
            Project project = e.getProject();
            e.getPresentation().setEnabledAndVisible(project != null && selection != null && selection.getCommits().size() == 1
                    && gitRoots(project).contains(selection.getCommits().getFirst().getRoot()));
        }

        @Override public void actionPerformed(@NotNull AnActionEvent e) {
            Project project = e.getProject();
            var selection = e.getData(VcsLogDataKeys.VCS_LOG_COMMIT_SELECTION);
            if (project == null || selection == null || selection.getCommits().size() != 1) return;
            var commit = selection.getCommits().getFirst();
            var root = commit.getRoot();
            if (!gitRoots(project).contains(root)) return;
            link(project, root, "commit-" + commit.getHash().asString().toLowerCase(Locale.ROOT) + ".json");
        }
    }

    public static final class LinkMergeRequest extends DumbAwareAction {
        @Override public void actionPerformed(@NotNull AnActionEvent e) {
            Project project = e.getProject();
            if (project == null || !trusted(project)) return;
            List<VirtualFile> roots = gitRoots(project);
            if (roots.isEmpty()) {
                message(project, "열려 있는 Git 저장소가 없습니다.", NotificationType.INFORMATION);
                return;
            }
            int root = choose(project, "변경 기록을 관리할 Git 저장소", roots.stream().map(VirtualFile::getPath).toList());
            if (root < 0) return;
            String input = Messages.showInputDialog(project, "이 저장소의 GitLab MR 번호 (예: !91)", "DEV-P-BARA", null);
            if (input == null) return;
            if (!input.strip().matches("!?[1-9][0-9]{0,18}")) {
                message(project, "올바른 MR 번호를 입력하세요.", NotificationType.WARNING);
                return;
            }
            link(project, roots.get(root), "mr-" + input.strip().replaceFirst("^!", "") + ".json");
        }
    }

    public static final class Browse extends DumbAwareAction {
        @Override public void actionPerformed(@NotNull AnActionEvent e) {
            if (e.getProject() != null) browse(e.getProject(), null);
        }
    }

    private static void link(Project project, VirtualFile root, String name) {
        if (!trusted(project)) return;
        String input = Messages.showInputDialog(project, "연결할 SPEC·Space ID (여러 개는 쉼표로 구분)", "DEV-P-BARA", null);
        if (input == null) return;
        var targets = Arrays.stream(input.split(",", -1)).map(String::strip).toList();
        if (targets.stream().anyMatch(id -> !ChangeFiles.TARGET.matcher(id).matches())) {
            message(project, "올바른 SPEC·Space ID를 입력하세요.", NotificationType.WARNING);
            return;
        }
        var existing = root.findFileByRelativePath(".devpbara/changes/" + name);
        var documents = FileDocumentManager.getInstance();
        if (existing != null && documents.isFileModified(existing)) {
            message(project, "편집 중인 연결 파일을 먼저 저장하세요.", NotificationType.WARNING);
            return;
        }
        background(project, "변경 연결 저장", () -> {
            ChangeFiles.link(root.toNioPath(), name, targets);
            return name;
        }, file -> {
            LocalFileSystem.getInstance().refreshNioFiles(List.of(root.toNioPath().resolve(".devpbara")), true, true, null);
            message(project, ".devpbara/changes/" + file + "에 연결을 기록했습니다.", NotificationType.INFORMATION);
        });
    }

    public static void browse(Project project, String selectedTarget) {
        if (!trusted(project)) return;
        String input = selectedTarget == null
                ? Messages.showInputDialog(project, "관련 변경을 찾을 SPEC 또는 Space ID", "DEV-P-BARA", null)
                : selectedTarget;
        if (input == null) return;
        String target = input.strip();
        if (!ChangeFiles.TARGET.matcher(target).matches()) {
            message(project, "올바른 SPEC·Space ID를 입력하세요.", NotificationType.WARNING);
            return;
        }
        var roots = gitRoots(project);
        background(project, "로컬 변경 연결 조회", () -> lookup(roots, target), result -> {
            if (result.skipped() > 0) {
                message(project, "읽지 못한 변경 연결 파일 " + result.skipped() + "개를 건너뛰었습니다.", NotificationType.WARNING);
            }
            if (result.changes().isEmpty()) {
                message(project, target + "의 로컬 연결이 없습니다.", NotificationType.INFORMATION);
                return;
            }
            int choice = Messages.showChooseDialog(project, target + " · 저장소의 관련 변경", "DEV-P-BARA", null,
                    result.changes().stream().map(LocalChange::label).toArray(String[]::new), result.changes().getFirst().label());
            if (choice >= 0) open(project, result.changes().get(choice), target);
        });
    }

    private static Lookup lookup(List<VirtualFile> roots, String target) throws IOException {
        var result = new ArrayList<LocalChange>();
        int skipped = 0;
        for (VirtualFile folder : roots) {
            Path root = folder.toNioPath();
            Path directory = ChangeFiles.directory(root, false);
            if (directory == null) continue;
            try (var files = Files.list(directory)) {
                for (Path file : files.sorted().toList()) {
                    String name = file.getFileName().toString();
                    var commit = ChangeFiles.COMMIT.matcher(name);
                    var mr = ChangeFiles.MR.matcher(name);
                    boolean isCommit = commit.matches();
                    if (!isCommit && !mr.matches()) continue;
                    try {
                        if (!ChangeFiles.includes(file, target)) continue;
                    } catch (IOException e) {
                        skipped++;
                        continue;
                    }
                    if (isCommit) {
                        String sha = commit.group(1);
                        String label = sha.substring(0, 8);
                        try {
                            String title = git(root, "show", "-s", "--format=%s", sha, "--").strip();
                            if (!title.isEmpty()) label += " · " + title;
                        } catch (ExecutionException | IOException ignored) {
                            // 기록은 남아 있지만 이 작업 트리에 커밋이 없을 수 있다.
                        }
                        result.add(new LocalChange(root, sha, root.getFileName() + " · " + label));
                    } else {
                        result.add(new LocalChange(root, null, root.getFileName() + " · MR !" + mr.group(1) + " (웹에서 보기)"));
                    }
                }
            }
        }
        return new Lookup(result, skipped);
    }

    private static void open(Project project, LocalChange change, String id) {
        if (change.sha() == null) {
            BrowserUtil.browse(DevpbaraSettings.getInstance().serverUrl() + (id.startsWith("SPEC-") ? "/view/" : "/spaces/") + id);
            return;
        }
        background(project, "커밋 diff 확인", () -> git(change.root(), "show", "--no-ext-diff", "--no-textconv",
                "--no-color", "--diff-merges=first-parent", change.sha(), "--"), diff -> {
            var file = new LightVirtualFile(change.sha().substring(0, 8) + ".diff", diff);
            file.setWritable(false);
            FileEditorManager.getInstance(project).openFile(file, true);
        });
    }

    private static String git(Path root, String... args) throws ExecutionException, IOException {
        var command = new GeneralCommandLine("git", "--no-pager").withWorkDirectory(root.toFile())
                .withCharset(StandardCharsets.UTF_8).withParameters(args);
        var output = new CapturingProcessHandler(command).runProcess(15_000);
        if (output.isTimeout() || output.getExitCode() != 0) {
            throw new IOException("Git 이력을 읽지 못했습니다. 로컬 저장소에 커밋이 있는지 확인하세요.");
        }
        return output.getStdout();
    }

    private static List<VirtualFile> gitRoots(Project project) {
        return Arrays.stream(ProjectLevelVcsManager.getInstance(project).getAllVcsRoots())
                .filter(root -> root.getVcs() != null && "Git".equals(root.getVcs().getName()))
                .map(root -> root.getPath()).filter(file -> file.isInLocalFileSystem()).distinct().toList();
    }

    private static boolean trusted(Project project) {
        if (TrustedProjects.isTrusted(project)) return true;
        message(project, "신뢰하는 프로젝트에서 Git 변경을 확인할 수 있습니다.", NotificationType.WARNING);
        return false;
    }

    private static int choose(Project project, String label, List<String> choices) {
        if (choices.size() == 1) return 0;
        return Messages.showChooseDialog(project, label, "DEV-P-BARA", null,
                choices.toArray(String[]::new), choices.getFirst());
    }

    private static void message(Project project, String message, NotificationType type) {
        NotificationGroupManager.getInstance().getNotificationGroup(Devpbara.NOTIFICATION_GROUP)
                .createNotification(message, type).notify(project);
    }

    private static <T> void background(Project project, String title, Callable<T> operation, Consumer<T> success) {
        new Task.Backgroundable(project, title, false) {
            private T result;
            private String error;

            @Override public void run(@NotNull ProgressIndicator indicator) {
                try {
                    result = operation.call();
                } catch (IOException | ExecutionException e) {
                    error = e.getMessage();
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }

            @Override public void onSuccess() {
                if (project.isDisposed()) return;
                if (error != null) message(project, error, NotificationType.ERROR);
                else success.accept(result);
            }
        }.queue();
    }
}
