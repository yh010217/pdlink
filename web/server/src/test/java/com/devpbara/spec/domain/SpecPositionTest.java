package com.devpbara.spec.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.devpbara.common.error.BusinessException;
import org.junit.jupiter.api.Test;

class SpecPositionTest {

    @Test
    void 드래그_방향과_무관하게_좌상단_우하단으로_정렬된다() {
        SpecPosition position = SpecPosition.of(0.5, 0.6, 0.1, 0.2);

        assertThat(position).isEqualTo(new SpecPosition(0.1, 0.2, 0.5, 0.6));
    }

    @Test
    void 범위를_벗어나거나_너무_작은_영역은_거부한다() {
        assertThatThrownBy(() -> SpecPosition.of(-0.1, 0, 0.5, 0.5)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> SpecPosition.of(0, 0, 1.1, 0.5)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> SpecPosition.of(0.3, 0.3, 0.3, 0.5)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> SpecPosition.of(Double.NaN, 0, 0.5, 0.5)).isInstanceOf(BusinessException.class);
    }
}
