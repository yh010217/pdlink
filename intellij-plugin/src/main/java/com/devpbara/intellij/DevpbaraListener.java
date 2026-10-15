package com.devpbara.intellij;

import com.intellij.util.messages.Topic;

/** 로그인·로그아웃·설정 변경 알림 (애플리케이션 메시지 버스). */
public interface DevpbaraListener {

    Topic<DevpbaraListener> TOPIC = Topic.create("DEV-P-BARA state", DevpbaraListener.class);

    /**
     * @param serverChanged 서버 주소가 바뀌었으면 true (열린 패널은 새 주소로 다시 로드)
     */
    void stateChanged(boolean serverChanged);
}
