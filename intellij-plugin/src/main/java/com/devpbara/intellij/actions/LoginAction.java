package com.devpbara.intellij.actions;

import com.devpbara.intellij.auth.LoginFlow;
import com.intellij.openapi.actionSystem.ActionUpdateThread;
import com.intellij.openapi.actionSystem.AnAction;
import com.intellij.openapi.actionSystem.AnActionEvent;

/** Tools › DEV-P-BARA › 로그인 */
public final class LoginAction extends AnAction {

    @Override
    public void actionPerformed(AnActionEvent e) {
        LoginFlow.login(e.getProject());
    }

    @Override
    public ActionUpdateThread getActionUpdateThread() {
        return ActionUpdateThread.BGT;
    }
}
