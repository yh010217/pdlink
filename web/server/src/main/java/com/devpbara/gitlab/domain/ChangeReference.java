package com.devpbara.gitlab.domain;

import java.util.Optional;
import java.util.regex.Pattern;

public record ChangeReference(Kind kind, String ref) {

    public enum Kind { COMMIT, MR }

    public static final String DIRECTORY = ".devpbara/changes";
    public static final String TARGET_PATTERN =
            "(?:SPEC-[1-9][0-9]{0,18}|SPACE-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})";
    private static final Pattern FILE = Pattern.compile(
            Pattern.quote(DIRECTORY) + "/(?:commit-([0-9a-f]{40}|[0-9a-f]{64})|mr-([1-9][0-9]{0,18}))\\.json");

    public static Optional<ChangeReference> fromPath(String path) {
        var match = FILE.matcher(path);
        if (!match.matches()) return Optional.empty();
        return Optional.of(match.group(1) != null
                ? new ChangeReference(Kind.COMMIT, match.group(1))
                : new ChangeReference(Kind.MR, match.group(2)));
    }

    public String webPath() {
        return (kind == Kind.COMMIT ? "/-/commit/" : "/-/merge_requests/") + ref;
    }
}
