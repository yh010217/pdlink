package com.devpbara.common.health;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class HealthControllerTest {

    @Test
    void 헬스체크는_UP을_반환한다() {
        assertThat(new HealthController().health().status()).isEqualTo("UP");
    }
}
