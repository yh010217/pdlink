package com.devpbara.intellij.parser;

/**
 * 코드에서 찾은 스펙 참조 한 개.
 *
 * @param specId 예: {@code SPEC-104}
 * @param line   0-base 줄 번호 (위치만 찾은 경우 -1)
 * @param start  매칭 시작 (포함)
 * @param end    매칭 끝 (미포함)
 */
public record SpecReference(String specId, int line, int start, int end) {
}
