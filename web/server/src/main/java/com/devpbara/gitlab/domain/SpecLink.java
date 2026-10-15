package com.devpbara.gitlab.domain;

/**
 * 코드 한 곳의 스펙 참조 (spec_links 한 행). 파일 단위로 통째로 교체되므로 불변 값.
 *
 * @param specNumber SPEC-n의 n (존재하지 않는 스펙일 수도 있음)
 * @param lineNumber 1-base
 */
public record SpecLink(long specNumber, String filePath, int lineNumber, String commitSha, String lineText) {

    public static SpecLink of(SpecCommentParser.Found found, String filePath, String commitSha) {
        return new SpecLink(found.specNumber(), filePath, found.lineNumber(), commitSha, found.lineText());
    }
}
