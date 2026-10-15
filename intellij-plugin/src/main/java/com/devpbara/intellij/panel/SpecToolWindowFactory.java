package com.devpbara.intellij.panel;

import com.intellij.openapi.project.DumbAware;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.wm.ToolWindow;
import com.intellij.openapi.wm.ToolWindowFactory;
import com.intellij.ui.content.Content;
import com.intellij.ui.content.ContentFactory;

/** 오른쪽 "DEV-P-BARA" Tool Window (T4-05). 내용은 {@link SpecPanelService}가 관리한다. */
public final class SpecToolWindowFactory implements ToolWindowFactory, DumbAware {

    @Override
    public void createToolWindowContent(Project project, ToolWindow toolWindow) {
        Content content = ContentFactory.getInstance()
                .createContent(SpecPanelService.getInstance(project).component(), "기획서", false);
        toolWindow.getContentManager().addContent(content);
        var tree = new com.devpbara.intellij.mapping.MappingTree(project);
        Content connections = ContentFactory.getInstance().createContent(tree, "연결", false);
        connections.setDisposer(tree);
        toolWindow.getContentManager().addContent(connections);
    }
}
