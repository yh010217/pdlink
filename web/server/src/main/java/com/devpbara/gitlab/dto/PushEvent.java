package com.devpbara.gitlab.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/** GitLab Push Hook 페이로드 중 필요한 필드. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PushEvent(String ref, String before, String after, Project project) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Project(
            long id,
            @JsonProperty("path_with_namespace") String pathWithNamespace,
            @JsonProperty("web_url") String webUrl) {
    }
}
