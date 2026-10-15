package com.devpbara.intellij.auth;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.api.ApiException;
import com.devpbara.intellij.api.DevpbaraApi;
import com.intellij.notification.NotificationGroupManager;
import com.intellij.notification.NotificationType;
import com.intellij.openapi.progress.ProgressIndicator;
import com.intellij.openapi.progress.ProgressManager;
import com.intellij.openapi.progress.Task;
import com.intellij.openapi.project.Project;

/** 로그인 창 → 로그인 API(백그라운드) → 결과 알림. */
public final class LoginFlow {

    private LoginFlow() {
    }

    public static void login(Project project) {
        LoginDialog dialog = new LoginDialog(project);
        if (!dialog.showAndGet()) {
            return;
        }
        String loginId = dialog.loginId();
        String password = dialog.password();
        ProgressManager.getInstance().run(new Task.Backgroundable(project, "DEV-P-BARA 로그인 중…", false) {
            @Override
            public void run(ProgressIndicator indicator) {
                try {
                    DevpbaraApi.login(loginId, password);
                    showNotification(project, "DEV-P-BARA에 로그인했습니다.", NotificationType.INFORMATION);
                    Devpbara.refreshAll(false);
                } catch (ApiException e) {
                    showNotification(project, "로그인 실패: " + e.getMessage(), NotificationType.ERROR);
                }
            }
        });
    }

    public static void logout(Project project) {
        ProgressManager.getInstance().run(new Task.Backgroundable(project, "DEV-P-BARA 로그아웃", false) {
            @Override
            public void run(ProgressIndicator indicator) {
                AuthStore.getInstance().clear();
                showNotification(project, "DEV-P-BARA에서 로그아웃했습니다.", NotificationType.INFORMATION);
                Devpbara.refreshAll(false);
            }
        });
    }

    static void showNotification(Project project, String content, NotificationType type) {
        NotificationGroupManager.getInstance()
                .getNotificationGroup(Devpbara.NOTIFICATION_GROUP)
                .createNotification(content, type)
                .notify(project);
    }
}
