package com.devpbara.intellij.actions;

import com.devpbara.intellij.mapping.MappingActions;
import com.intellij.openapi.actionSystem.*;
import com.intellij.openapi.project.DumbAwareAction;

public final class AddMappingAction extends DumbAwareAction {
    @Override public void actionPerformed(AnActionEvent e) {
        if (e.getProject() != null) MappingActions.add(e.getProject(), e.getData(CommonDataKeys.EDITOR));
    }
    @Override public void update(AnActionEvent e) { e.getPresentation().setEnabled(e.getProject() != null && e.getData(CommonDataKeys.EDITOR) != null); }
    @Override public ActionUpdateThread getActionUpdateThread() { return ActionUpdateThread.BGT; }
}
