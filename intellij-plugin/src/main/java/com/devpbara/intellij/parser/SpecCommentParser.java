package com.devpbara.intellij.parser;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * {@code @spec} 주석 인식 (T4-02). 규칙·예시는 tasks/spec-comment-format.md (C-23) — 모든 Step 공통.
 * IntelliJ API에 의존하지 않는 순수 Java라 단위 테스트로 검증한다.
 */
public final class SpecCommentParser {

    /** 그룹 1 = 스펙 ID. 공통 문서의 정규식과 반드시 같게 유지 */
    public static final Pattern SPEC_COMMENT_PATTERN = Pattern.compile("@spec(?:-id)?:\\s*(?:\\S*/view/)?(SPEC-\\d+)");

    /** 스펙 ID 단독 형식 (입력 검증용) */
    public static final Pattern SPEC_ID_PATTERN = Pattern.compile("SPEC-\\d+");

    private static final String MARKER = "@spec";

    private SpecCommentParser() {
    }

    /** 한 줄에서 찾은 스펙 참조 (여러 개 가능). 위치는 줄 기준. */
    public static List<SpecReference> findInLine(CharSequence line, int lineNumber) {
        List<SpecReference> result = new ArrayList<>();
        Matcher matcher = SPEC_COMMENT_PATTERN.matcher(line);
        while (matcher.find()) {
            result.add(new SpecReference(matcher.group(1), lineNumber, matcher.start(), matcher.end()));
        }
        return result;
    }

    /**
     * 문서 전체 텍스트에서 찾은 스펙 참조. 위치는 <b>문서 전체 기준 offset</b>
     * ({@code start}/{@code end}), 줄 번호는 0-base.
     */
    public static List<SpecReference> findInText(CharSequence text) {
        List<SpecReference> result = new ArrayList<>();
        int length = text.length();
        int lineStart = 0;
        int lineNumber = 0;
        while (lineStart <= length) {
            int lineEnd = indexOf(text, '\n', lineStart);
            int contentEnd = lineEnd;
            if (contentEnd > lineStart && text.charAt(contentEnd - 1) == '\r') {
                contentEnd--;
            }
            CharSequence line = text.subSequence(lineStart, contentEnd);
            if (contains(line, MARKER)) {
                for (SpecReference ref : findInLine(line, lineNumber)) {
                    result.add(new SpecReference(ref.specId(), lineNumber, lineStart + ref.start(), lineStart + ref.end()));
                }
            }
            if (lineEnd == length) {
                break;
            }
            lineStart = lineEnd + 1;
            lineNumber++;
        }
        return result;
    }

    /** offset 위치(문서 기준)에 걸친 스펙 참조. 없으면 null */
    public static SpecReference findAt(CharSequence text, int offset) {
        int length = text.length();
        if (offset < 0 || offset > length) {
            return null;
        }
        int lineStart = offset;
        while (lineStart > 0 && text.charAt(lineStart - 1) != '\n') {
            lineStart--;
        }
        int lineEnd = indexOf(text, '\n', offset);
        CharSequence line = text.subSequence(lineStart, lineEnd);
        if (!contains(line, MARKER)) {
            return null;
        }
        for (SpecReference ref : findInLine(line, 0)) {
            int start = lineStart + ref.start();
            int end = lineStart + ref.end();
            if (offset >= start && offset <= end) {
                return new SpecReference(ref.specId(), -1, start, end);
            }
        }
        return null;
    }

    private static int indexOf(CharSequence text, char c, int from) {
        for (int i = from; i < text.length(); i++) {
            if (text.charAt(i) == c) {
                return i;
            }
        }
        return text.length();
    }

    private static boolean contains(CharSequence text, String token) {
        return text.toString().contains(token);
    }
}
