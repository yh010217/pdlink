package com.devpbara.intellij.panel;

import com.devpbara.intellij.Devpbara;
import com.devpbara.intellij.DevpbaraListener;
import com.devpbara.intellij.auth.LoginFlow;
import com.devpbara.intellij.changes.ChangeActions;
import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.ide.BrowserUtil;
import com.intellij.ide.ui.LafManagerListener;
import com.intellij.notification.NotificationAction;
import com.intellij.notification.NotificationGroupManager;
import com.intellij.notification.NotificationType;
import com.intellij.openapi.Disposable;
import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.components.Service;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.Disposer;
import com.intellij.openapi.wm.ToolWindow;
import com.intellij.openapi.wm.ToolWindowManager;
import com.intellij.ui.JBColor;
import com.intellij.ui.components.JBLabel;
import com.intellij.ui.content.Content;
import com.intellij.ui.jcef.JBCefApp;
import com.intellij.util.concurrency.AppExecutorUtil;
import com.intellij.util.messages.MessageBusConnection;
import com.intellij.util.ui.UIUtil;
import java.awt.BorderLayout;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import javax.swing.JComponent;
import javax.swing.JButton;
import javax.swing.JPanel;
import javax.swing.SwingConstants;

/**
 * 프로젝트별 스펙 Tool Window 상태 (T4-05). 브라우저 하나를 재사용하고, 서버 주소가 바뀌면 새로 만든다.
 * JCEF를 못 쓰는 환경이면 웹 브라우저로 연다.
 */
@Service(Service.Level.PROJECT)
public final class SpecPanelService implements Disposable {

    private final Project project;
    private final JPanel root = new JPanel(new BorderLayout());
    private final JComponent placeholder;
    private SpecBrowser browser;
    private String selectedTarget;

    public SpecPanelService(Project project) {
        this.project = project;
        JBLabel label = new JBLabel("<html><center>코드의 <code>@spec</code> 주석 위 스펙 이름을 클릭하면<br>여기에 기획서가 열립니다.</center></html>",
                SwingConstants.CENTER);
        label.setForeground(UIUtil.getContextHelpForeground());
        placeholder = label;
        root.add(placeholder, BorderLayout.CENTER);

        MessageBusConnection connection = ApplicationManager.getApplication().getMessageBus().connect(this);
        connection.subscribe(DevpbaraListener.TOPIC, (DevpbaraListener) this::onStateChanged);
        connection.subscribe(LafManagerListener.TOPIC, (LafManagerListener) source -> {
            if (browser != null) {
                browser.setTheme(currentTheme());
            }
        });
    }

    public static SpecPanelService getInstance(Project project) {
        return project.getService(SpecPanelService.class);
    }

    /** Tool Window에 넣을 화면 */
    JComponent component() {
        return root;
    }

    /** 스펙을 Tool Window에 연다 (EDT) */
    public void open(String specId) {
        DevpbaraSettings settings = DevpbaraSettings.getInstance();
        if (!JBCefApp.isSupported()) {
            BrowserUtil.browse(settings.serverUrl() + "/view/" + URLEncoder.encode(specId, StandardCharsets.UTF_8));
            return;
        }
        ToolWindow toolWindow = ToolWindowManager.getInstance(project).getToolWindow(Devpbara.TOOL_WINDOW_ID);
        if (toolWindow == null) {
            return;
        }
        toolWindow.show(() -> {
            for (Content content : toolWindow.getContentManager().getContents()) {
                if (content.getComponent() == root) toolWindow.getContentManager().setSelectedContent(content);
            }
            if (browser == null || !browser.serverUrl().equals(settings.serverUrl())) {
                replaceBrowser(new SpecBrowser(settings.serverUrl(), settings.serverOrigin(), new BrowserCallbacks()));
            }
            browser.show(specId, currentTheme());
            selectedTarget = specId;
            setTitle(toolWindow, specId);
        });
    }

    private void onStateChanged(boolean serverChanged) {
        if (browser == null) {
            return;
        }
        if (serverChanged) {
            // 다음 열기 때 새 주소로
            replaceBrowser(null);
            return;
        }
        SpecBrowser current = browser;
        AppExecutorUtil.getAppExecutorService().execute(current::sendToken);
    }

    private void replaceBrowser(SpecBrowser next) {
        if (browser != null) {
            Disposer.dispose(browser);
        }
        browser = next;
        root.removeAll();
        if (next != null) {
            Disposer.register(this, next);
            root.add(next.component(), BorderLayout.CENTER);
            var changes = new JButton("로컬 관련 변경…");
            changes.addActionListener(e -> ChangeActions.browse(project, selectedTarget));
            root.add(changes, BorderLayout.SOUTH);
        } else {
            root.add(placeholder, BorderLayout.CENTER);
        }
        root.revalidate();
        root.repaint();
    }

    private void setTitle(ToolWindow toolWindow, String title) {
        for (Content content : toolWindow.getContentManager().getContents()) {
            if (content.getComponent() == root) content.setDisplayName(title);
        }
    }

    private static String currentTheme() {
        return JBColor.isBright() ? "light" : "dark";
    }

    @Override
    public void dispose() {
        browser = null;
    }

    /** embed 화면 → 플러그인 (CEF 스레드에서 호출됨) */
    private final class BrowserCallbacks implements SpecBrowser.Callbacks {
        @Override
        public void loginRequired(SpecBrowser source) {
            ApplicationManager.getApplication().invokeLater(() -> {
                if (project.isDisposed()) {
                    return;
                }
                NotificationGroupManager.getInstance()
                        .getNotificationGroup(Devpbara.NOTIFICATION_GROUP)
                        .createNotification("DEV-P-BARA 로그인이 필요합니다.", NotificationType.INFORMATION)
                        .addAction(NotificationAction.createSimpleExpiring("로그인", () -> LoginFlow.login(project)))
                        .notify(project);
            });
        }

        @Override
        public void contentChanged(SpecBrowser source, String targetId) {
            ApplicationManager.getApplication().invokeLater(() -> {
                if (project.isDisposed() || source != browser) return;
                ToolWindow toolWindow = ToolWindowManager.getInstance(project).getToolWindow(Devpbara.TOOL_WINDOW_ID);
                if (toolWindow != null) {
                    selectedTarget = targetId;
                    if (targetId != null) setTitle(toolWindow, targetId);
                }
            });
        }
    }
}
