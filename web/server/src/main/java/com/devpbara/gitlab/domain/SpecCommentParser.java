package com.devpbara.gitlab.domain;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 코드 속 {@code @spec} 주석 인식 (C-23). 규칙·예시는 tasks/spec-comment-format.md — 모든 Step 공통.
 * 정규식을 바꾸면 Step 1 FE, Step 2 확장, Step 4 플러그인도 함께 바꾼다.
 */
public final class SpecCommentParser {

    /** 그룹 1 = SPEC-n의 n */
    public static final Pattern PATTERN = Pattern.compile("@spec(?:-id)?:\\s*(?:\\S*/view/)?SPEC-(\\d+)");

    /** 저장할 줄 내용 최대 길이 */
    public static final int MAX_LINE_TEXT = 500;

    private SpecCommentParser() {
    }

    /**
     * @param lineNumber 1-base
     * @param lineText   앞뒤 공백 제거, 최대 {@link #MAX_LINE_TEXT}자
     */
    public record Found(long specNumber, int lineNumber, String lineText) {
    }

    public static List<Found> parse(String text) {
        List<Found> result = new ArrayList<>();
        String[] lines = text.split("\\r?\\n", -1);
        for (int i = 0; i < lines.length; i++) {
            String line = lines[i];
            if (!line.contains("@spec")) {
                continue;
            }
            Matcher matcher = PATTERN.matcher(line);
            while (matcher.find()) {
                Long number = parseNumber(matcher.group(1));
                if (number != null) {
                    result.add(new Found(number, i + 1, trimLine(line)));
                }
            }
        }
        return result;
    }

    /** 한 줄에서 찾은 스펙 번호들 */
    public static List<Long> parseLine(String line) {
        return parse(line).stream().map(Found::specNumber).toList();
    }

    /** 범위를 넘는 숫자·0은 무시 */
    private static Long parseNumber(String digits) {
        try {
            long value = Long.parseLong(digits);
            return value > 0 ? value : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String trimLine(String line) {
        String trimmed = line.strip();
        return trimmed.length() > MAX_LINE_TEXT ? trimmed.substring(0, MAX_LINE_TEXT) : trimmed;
    }
}
