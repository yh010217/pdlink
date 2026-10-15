package com.devpbara.spec.domain;

import com.devpbara.common.error.BusinessException;

/**
 * 핀 영역. 페이지 이미지 기준 0~1 정규화 비율, (x1,y1)=좌상단 / (x2,y2)=우하단 (C-01).
 * 드래그 방향과 무관하게 만들려면 {@link #of}를 쓴다.
 */
public record SpecPosition(double x1, double y1, double x2, double y2) {

    /** 너무 작은 박스(사실상 클릭) 거부용 최소 너비·높이. 픽셀 기준 최소 크기는 FE에서 따로 막는다. */
    public static final double MIN_SIZE = 0.001;

    public SpecPosition {
        requireRatio(x1, "x1");
        requireRatio(y1, "y1");
        requireRatio(x2, "x2");
        requireRatio(y2, "y2");
        if (x2 - x1 < MIN_SIZE || y2 - y1 < MIN_SIZE) {
            throw BusinessException.invalidInput("영역이 너무 작거나 좌표 순서가 잘못됐습니다.");
        }
    }

    /** 드래그 시작점과 끝점으로 만든다. 좌상단/우하단으로 정렬한다. */
    public static SpecPosition of(double ax, double ay, double bx, double by) {
        return new SpecPosition(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by));
    }

    private static void requireRatio(double value, String name) {
        if (!Double.isFinite(value) || value < 0 || value > 1) {
            throw BusinessException.invalidInput(name + "는 0~1 사이여야 합니다: " + value);
        }
    }
}
