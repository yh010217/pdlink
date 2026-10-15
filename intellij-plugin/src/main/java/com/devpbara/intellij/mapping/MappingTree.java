package com.devpbara.intellij.mapping;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.api.SpecCache;
import com.devpbara.intellij.api.SpecLookup;
import com.intellij.openapi.Disposable;
import com.intellij.openapi.fileEditor.FileEditorManager;
import com.intellij.openapi.project.Project;
import com.intellij.ui.components.JBScrollPane;
import com.intellij.ui.treeStructure.Tree;
import java.awt.*;
import java.awt.event.*;
import java.util.*;
import javax.swing.*;
import javax.swing.tree.*;

/** Unordered links grouped by SPEC. Double click navigates; Open displays a linked spec. */
public final class MappingTree extends JPanel implements Disposable {
    private final Project project;
    private final Tree tree = new Tree(new DefaultMutableTreeNode("DEV-P-BARA"));
    public MappingTree(Project project) {
        super(new BorderLayout()); this.project = project;
        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT));
        button(toolbar, "연결 추가", () -> MappingActions.add(project, FileEditorManager.getInstance(project).getSelectedTextEditor()));
        button(toolbar, "기획서 보기", () -> { var ref = selected(); if (ref != null) MappingActions.choose(project, java.util.List.of(ref)); });
        button(toolbar, "연결 삭제", () -> { var ref = selected(); if (ref != null) MappingActions.remove(project, ref); });
        button(toolbar, "새로고침", () -> { Devpbara.refreshAll(false); MappingService.get(project).refresh(); });
        add(toolbar, BorderLayout.NORTH); add(new JBScrollPane(tree), BorderLayout.CENTER);
        tree.setRootVisible(false);
        tree.addMouseListener(new MouseAdapter() {
            @Override public void mouseClicked(MouseEvent e) {
                if (e.getClickCount() == 2) {
                    var ref = selected(); if (ref != null) MappingActions.navigate(project, ref);
                    else if (tree.getLastSelectedPathComponent() instanceof DefaultMutableTreeNode node && node.getUserObject() instanceof MappingService.Entry entry)
                        new com.intellij.openapi.fileEditor.OpenFileDescriptor(project, entry.file()).navigate(true);
                }
            }
        });
        tree.setCellRenderer(new DefaultTreeCellRenderer() {
            @Override public Component getTreeCellRendererComponent(JTree t, Object value, boolean selected, boolean expanded, boolean leaf, int row, boolean focus) {
                super.getTreeCellRendererComponent(t, value, selected, expanded, leaf, row, focus);
                Object object = ((DefaultMutableTreeNode) value).getUserObject();
                if (object instanceof MappingService.Resolved ref) setText((ref.status().equals("OK") ? "" : "⚠ ") + Objects.toString(ref.link().symbol(), "파일 전체") + " · " + ref.link().file() + (ref.line() == null ? " · " + MappingFile.message(ref.status()) : ":" + ref.line()) + (ref.link().note() == null ? "" : " — " + ref.link().note()));
                if (object instanceof MappingService.Entry entry) setText("⚠ " + entry.file().getName() + " · " + Objects.toString(entry.parsed().error(), "항목 형식 오류"));
                return this;
            }
        });
        MappingService.get(project).listen(this::reload, this);
        reload();
    }
    private void button(JPanel bar, String label, Runnable action) { JButton button = new JButton(label); button.addActionListener(e -> action.run()); bar.add(button); }
    private MappingService.Resolved selected() {
        return tree.getLastSelectedPathComponent() instanceof DefaultMutableTreeNode node && node.getUserObject() instanceof MappingService.Resolved ref ? ref : null;
    }
    private void reload() {
        DefaultMutableTreeNode root = new DefaultMutableTreeNode("DEV-P-BARA");
        Map<String, DefaultMutableTreeNode> groups = new TreeMap<>();
        var snapshot = MappingService.get(project).snapshot();
        for (var entry : snapshot.entries()) if (entry.parsed().error() != null || !entry.parsed().issues().isEmpty()) root.add(new DefaultMutableTreeNode(entry));
        for (var ref : snapshot.links()) groups.computeIfAbsent(ref.link().spec(), DefaultMutableTreeNode::new).add(new DefaultMutableTreeNode(ref));
        for (var group : groups.entrySet()) {
            String spec = group.getKey(); DefaultMutableTreeNode node = group.getValue(); root.add(node);
            SpecLookup cached = SpecCache.getInstance().peek(spec);
            node.setUserObject(label(spec, cached));
            if (cached == null) SpecCache.getInstance().get(spec).thenAccept(result -> com.intellij.openapi.application.ApplicationManager.getApplication().invokeLater(() -> {
                if (project.isDisposed() || ((DefaultTreeModel)tree.getModel()).getRoot() != root) return;
                node.setUserObject(label(spec, result)); ((DefaultTreeModel)tree.getModel()).nodeChanged(node);
            }));
        }
        tree.setModel(new DefaultTreeModel(root));
        for (int i = 0; i < tree.getRowCount(); i++) tree.expandRow(i);
    }
    private String label(String id, SpecLookup lookup) {
        if (lookup instanceof SpecLookup.Found found) return id + " · " + found.spec().name + (found.spec().deleted ? " (삭제됨)" : "");
        return id + (lookup instanceof SpecLookup.Unauthorized ? " · 로그인 필요" : lookup instanceof SpecLookup.NotFound ? " · 없는 스펙" : lookup instanceof SpecLookup.Failed ? " · 조회 실패" : " · 불러오는 중…");
    }
    @Override public void dispose() { }
}
