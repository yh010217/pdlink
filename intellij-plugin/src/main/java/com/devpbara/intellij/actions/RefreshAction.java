package com.devpbara.intellij.actions;

import com.devpbara.intellij.Devpbara;
import com.intellij.openapi.actionSystem.ActionUpdateThread;
import com.intellij.openapi.actionSystem.AnAction;
import com.intellij.openapi.actionSystem.AnActionEvent;

/** Tools › DEV-P-BARA › 스펙 정보 새로고침 (캐시 비우기) */
public final class RefreshAction extends AnAction {

    @Override
    public void actionPerformed(AnActionEvent e) {
        Devpbara.refreshAll(false);
    }

    @Override
    public ActionUpdateThread getActionUpdateThread() {
        return ActionUpdateThread.BGT;
    }
}
