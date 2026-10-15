package com.devpbara.intellij;

import com.devpbara.intellij.api.SpecCache;
import com.intellij.codeInsight.daemon.DaemonCodeAnalyzer;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.project.ProjectManager;

/** 플러그인 공통 동작. */
public final class Devpbara {

    public static final String NAME = "DEV-P-BARA";
    public static final String NOTIFICATION_GROUP = "DEV-P-BARA";
    public static final String TOOL_WINDOW_ID = "DEV-P-BARA";

    private Devpbara() {
    }

    /**
     * 캐시를 비우고 열린 편집기의 스펙 표시를 다시 계산한다.
     * 로그인·로그아웃·설정 변경·새로고침 액션에서 호출.
     */
    public static void refreshAll(boolean serverChanged) {
        SpecCache.getInstance().clear();
        ApplicationManager.getApplication().invokeLater(() -> {
            restartHighlighting();
            ApplicationManager.getApplication().getMessageBus().syncPublisher(DevpbaraListener.TOPIC).stateChanged(serverChanged);
        });
    }

    /** 열린 프로젝트의 Code Vision을 다시 계산 (조회 결과 도착 시 등) */
    public static void restartHighlighting() {
        for (Project project : ProjectManager.getInstance().getOpenProjects()) {
            if (!project.isDisposed()) {
                DaemonCodeAnalyzer.getInstance(project).restart();
            }
        }
    }
}
