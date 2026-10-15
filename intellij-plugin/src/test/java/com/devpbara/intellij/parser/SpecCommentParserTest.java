package com.devpbara.intellij.parser;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/** tasks/spec-comment-format.md 예시표 (공통 테스트 벡터). Step 2/3과 같은 결과여야 한다. */
class SpecCommentParserTest {

    static Stream<Arguments> commonExamples() {
        return Stream.of(
                Arguments.of("// @spec: http://localhost:8085/view/SPEC-104 (결제 예외처리)", List.of("SPEC-104")),
                Arguments.of("# @spec: https://devpbara.example.com/view/SPEC-7", List.of("SPEC-7")),
                Arguments.of("/* @spec: SPEC-12 */", List.of("SPEC-12")),
                Arguments.of("// @spec-id: SPEC-1042", List.of("SPEC-1042")),
                Arguments.of("-- @spec:SPEC-3", List.of("SPEC-3")),
                Arguments.of("<!-- @spec: http://h/view/SPEC-5 (a) --> // @spec: SPEC-6", List.of("SPEC-5", "SPEC-6")),
                Arguments.of("// @spec: http://h/docs/DOC-1?page=2&highlight=SPEC-9", List.of()),
                Arguments.of("// spec: SPEC-1", List.of()),
                Arguments.of("// @SPEC: SPEC-1", List.of()),
                Arguments.of("// @spec: spec-1", List.of()),
                Arguments.of("// @spec: SPEC-", List.of()),
                Arguments.of("// see SPEC-1", List.of()));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("commonExamples")
    void 공통_예시표(String input, List<String> expected) {
        List<String> actual = SpecCommentParser.findInLine(input, 0).stream().map(SpecReference::specId).toList();
        assertEquals(expected, actual);
    }

    @Test
    void 여러_줄_문서에서_줄_번호와_문서_offset을_찾는다() {
        String text = "const a = 1;\r\n  // @spec: SPEC-2 (x)\n// none";
        // 둘째 줄 시작 offset = 14 ("const a = 1;\r\n"), '@'는 그 줄 5번째 → 19, '@spec: SPEC-2'(13자) 끝 32
        assertEquals(List.of(new SpecReference("SPEC-2", 1, 19, 32)), SpecCommentParser.findInText(text));
    }

    @Test
    void offset_위치의_참조를_찾는다() {
        String text = "a\n// @spec: SPEC-9 (x)\nb";
        SpecReference ref = SpecCommentParser.findAt(text, 10);
        assertEquals("SPEC-9", ref.specId());
        assertEquals(5, ref.start());
        assertEquals(18, ref.end());
        assertNull(SpecCommentParser.findAt(text, 0));
        assertNull(SpecCommentParser.findAt(text, 20));
    }
}
