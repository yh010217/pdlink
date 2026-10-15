package com.devpbara.intellij.actions;

import com.devpbara.intellij.panel.SpecPanelService;
import com.devpbara.intellij.parser.SpecCommentParser;
import com.intellij.openapi.actionSystem.ActionUpdateThread;
import com.intellij.openapi.actionSystem.AnAction;
import com.intellij.openapi.actionSystem.AnActionEvent;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.ui.InputValidator;
import com.intellij.openapi.ui.Messages;

/** Tools › DEV-P-BARA › 스펙 ID로 열기 */
public final class OpenSpecByIdAction extends AnAction {

    @Override
    public void actionPerformed(AnActionEvent e) {
        Project project = e.getProject();
        if (project == null) {
            return;
        }
        String input = Messages.showInputDialog(project, "열 스펙 ID (예: SPEC-104)", "DEV-P-BARA", null, "", new InputValidator() {
            @Override
            public boolean checkInput(String value) {
                return SpecCommentParser.SPEC_ID_PATTERN.matcher(value.trim()).matches();
            }

            @Override
            public boolean canClose(String value) {
                return checkInput(value);
            }
        });
        if (input != null) {
            SpecPanelService.getInstance(project).open(input.trim());
        }
    }

    @Override
    public void update(AnActionEvent e) {
        e.getPresentation().setEnabled(e.getProject() != null);
    }

    @Override
    public ActionUpdateThread getActionUpdateThread() {
        return ActionUpdateThread.BGT;
    }
}
