package com.devpbara.gitlab.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.api.Test;

/** tasks/spec-comment-format.md 예시표 (Step 2 확장 테스트와 같은 표). */
class SpecCommentParserTest {

    static List<Arguments> cases() {
        return List.of(
                Arguments.of("// @spec: http://localhost:8085/view/SPEC-104 (결제 예외처리)", List.of(104L)),
                Arguments.of("# @spec: https://devpbara.example.com/view/SPEC-7", List.of(7L)),
                Arguments.of("/* @spec: SPEC-12 */", List.of(12L)),
                Arguments.of("// @spec-id: SPEC-1042", List.of(1042L)),
                Arguments.of("-- @spec:SPEC-3", List.of(3L)),
                Arguments.of("<!-- @spec: http://h/view/SPEC-5 (a) --> // @spec: SPEC-6", List.of(5L, 6L)),
                Arguments.of("// @spec: http://h/docs/DOC-1?page=2&highlight=SPEC-9", List.of()),
                Arguments.of("// spec: SPEC-1", List.of()),
                Arguments.of("// @SPEC: SPEC-1", List.of()),
                Arguments.of("// @spec: spec-1", List.of()),
                Arguments.of("// @spec: SPEC-", List.of()),
                Arguments.of("// see SPEC-1", List.of()));
    }

    @ParameterizedTest
    @MethodSource("cases")
    void 공통_예시표(String line, List<Long> expected) {
        assertThat(SpecCommentParser.parseLine(line)).isEqualTo(expected);
    }

    @Test
    void 줄_번호는_1부터_줄_내용은_공백_제거() {
        List<SpecCommentParser.Found> found = SpecCommentParser.parse("a\r\n    // @spec: SPEC-2 (x)  \nb");

        assertThat(found).containsExactly(new SpecCommentParser.Found(2, 2, "// @spec: SPEC-2 (x)"));
    }
}
