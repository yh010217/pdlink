package com.devpbara.intellij.auth;

import com.devpbara.intellij.settings.DevpbaraSettings;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.ui.DialogWrapper;
import com.intellij.openapi.ui.ValidationInfo;
import com.intellij.ui.components.JBLabel;
import com.intellij.ui.components.JBPasswordField;
import com.intellij.ui.components.JBTextField;
import com.intellij.util.ui.FormBuilder;
import com.intellij.util.ui.UIUtil;
import javax.swing.JComponent;

/** 로그인 입력 창 (아이디·비밀번호). 웹과 같은 계정 (C-21). */
public final class LoginDialog extends DialogWrapper {

    private final JBTextField loginId = new JBTextField(24);
    private final JBPasswordField password = new JBPasswordField();

    public LoginDialog(Project project) {
        super(project);
        setTitle("DEV-P-BARA 로그인");
        setOKButtonText("로그인");
        init();
    }

    @Override
    protected JComponent createCenterPanel() {
        JBLabel server = new JBLabel(DevpbaraSettings.getInstance().serverUrl());
        server.setForeground(UIUtil.getContextHelpForeground());
        return FormBuilder.createFormBuilder()
                .addLabeledComponent("서버", server)
                .addLabeledComponent("아이디", loginId)
                .addLabeledComponent("비밀번호", password)
                .getPanel();
    }

    @Override
    public JComponent getPreferredFocusedComponent() {
        return loginId;
    }

    @Override
    protected ValidationInfo doValidate() {
        if (loginId().isEmpty()) {
            return new ValidationInfo("아이디를 입력하세요.", loginId);
        }
        if (password.getPassword().length == 0) {
            return new ValidationInfo("비밀번호를 입력하세요.", password);
        }
        return null;
    }

    public String loginId() {
        return loginId.getText().trim();
    }

    public String password() {
        return new String(password.getPassword());
    }
}
