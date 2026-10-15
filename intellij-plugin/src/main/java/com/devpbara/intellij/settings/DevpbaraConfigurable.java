package com.devpbara.intellij.settings;

import com.devpbara.intellij.Devpbara;
import com.intellij.openapi.options.Configurable;
import com.intellij.openapi.options.ConfigurationException;
import com.intellij.ui.components.JBCheckBox;
import com.intellij.ui.components.JBLabel;
import com.intellij.ui.components.JBTextField;
import com.intellij.util.ui.FormBuilder;
import com.intellij.util.ui.UIUtil;
import java.net.URI;
import javax.swing.JComponent;
import javax.swing.JPanel;

/** Settings › Tools › DEV-P-BARA */
public final class DevpbaraConfigurable implements Configurable {

    private JBTextField serverUrl;
    private JBCheckBox codeVision;
    private JBCheckBox hoverImage;

    @Override
    public String getDisplayName() {
        return Devpbara.NAME;
    }

    @Override
    public JComponent createComponent() {
        serverUrl = new JBTextField();
        serverUrl.getEmptyText().setText(DevpbaraSettings.DEFAULT_SERVER_URL);
        codeVision = new JBCheckBox("@spec 주석 위에 스펙 이름 표시 (Code Vision)");
        hoverImage = new JBCheckBox("호버 문서에 기획서 페이지 이미지 표시");

        JBLabel serverHelp = new JBLabel("웹 화면 주소. 개발 서버는 http://localhost:5173, 배포 서버는 http://<PC IP>:8085. 바꾸면 다시 로그인");
        serverHelp.setForeground(UIUtil.getContextHelpForeground());

        JPanel panel = FormBuilder.createFormBuilder()
                .addLabeledComponent("서버 주소", serverUrl)
                .addComponentToRightColumn(serverHelp)
                .addComponent(codeVision)
                .addComponent(hoverImage)
                .addComponentFillVertically(new JPanel(), 0)
                .getPanel();
        reset();
        return panel;
    }

    @Override
    public boolean isModified() {
        DevpbaraSettings settings = DevpbaraSettings.getInstance();
        return !DevpbaraSettings.normalizeServerUrl(serverUrl.getText()).equals(settings.serverUrl())
                || codeVision.isSelected() != settings.codeVisionEnabled()
                || hoverImage.isSelected() != settings.hoverShowImage();
    }

    @Override
    public void apply() throws ConfigurationException {
        String url = DevpbaraSettings.normalizeServerUrl(serverUrl.getText());
        if (!isValidUrl(url)) {
            throw new ConfigurationException("서버 주소는 http:// 또는 https:// 로 시작해야 합니다.");
        }
        DevpbaraSettings settings = DevpbaraSettings.getInstance();
        boolean serverChanged = !url.equals(settings.serverUrl());
        DevpbaraSettings.State state = settings.getState();
        state.serverUrl = url;
        state.codeVisionEnabled = codeVision.isSelected();
        state.hoverShowImage = hoverImage.isSelected();
        Devpbara.refreshAll(serverChanged);
    }

    @Override
    public void reset() {
        DevpbaraSettings settings = DevpbaraSettings.getInstance();
        serverUrl.setText(settings.serverUrl());
        codeVision.setSelected(settings.codeVisionEnabled());
        hoverImage.setSelected(settings.hoverShowImage());
    }

    @Override
    public void disposeUIResources() {
        serverUrl = null;
        codeVision = null;
        hoverImage = null;
    }

    private static boolean isValidUrl(String url) {
        try {
            URI uri = URI.create(url);
            return ("http".equals(uri.getScheme()) || "https".equals(uri.getScheme())) && uri.getHost() != null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
