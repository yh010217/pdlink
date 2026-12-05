package com.devpbara.infrastructure.gitlab;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.DefaultUriBuilderFactory;

/** Spring RestClient 기반 GitLab API v4 구현. 인증: PRIVATE-TOKEN 헤더. */
@Component
public class RestGitLabClient implements GitLabClient {

    private static final int PER_PAGE = 100;
    /** 검색 결과 최대 페이지 (100 × 100 = 1만 건) */
    private static final int MAX_SEARCH_PAGES = 100;
    /** 트리 최대 페이지 (100 × 1000 = 10만 파일) */
    private static final int MAX_TREE_PAGES = 1000;
    /** GitLab compare가 돌려주는 diff 수 상한 근처면 잘렸다고 본다 */
    private static final int COMPARE_OVERFLOW_THRESHOLD = 1000;

    private final GitLabProperties properties;
    private final RestClient restClient;

    public RestGitLabClient(GitLabProperties properties) {
        this.properties = properties;
        this.restClient = properties.configured() ? buildClient(properties) : null;
    }

    private static RestClient buildClient(GitLabProperties properties) {
        // 경로 변수 값은 '/'까지 인코딩 (파일 경로·프로젝트 경로 → %2F, GitLab 규칙)
        DefaultUriBuilderFactory uriFactory = new DefaultUriBuilderFactory(properties.baseUrl() + "/api/v4");
        uriFactory.setEncodingMode(DefaultUriBuilderFactory.EncodingMode.VALUES_ONLY);
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(10_000);
        requestFactory.setReadTimeout(60_000);
        return RestClient.builder()
                .uriBuilderFactory(uriFactory)
                .requestFactory(requestFactory)
                .defaultHeader("PRIVATE-TOKEN", properties.token())
                .build();
    }

    @Override
    public boolean isConfigured() {
        return restClient != null;
    }

    @Override
    public GitLabProjectInfo getProject(String idOrPath) {
        ProjectJson json = call(c -> c.get().uri("/projects/{id}", idOrPath).retrieve().body(ProjectJson.class));
        return new GitLabProjectInfo(json.id(), json.pathWithNamespace(), json.webUrl(), json.defaultBranch());
    }

    @Override
    public String getBranchHeadSha(long projectId, String branch) {
        BranchJson json = call(c -> c.get()
                .uri("/projects/{id}/repository/branches/{branch}", projectId, branch)
                .retrieve().body(BranchJson.class));
        return json.commit().id();
    }

    @Override
    public CompareResult compare(long projectId, String fromSha, String toSha) {
        CompareJson json = call(c -> c.get()
                .uri("/projects/{id}/repository/compare?from={from}&to={to}", projectId, fromSha, toSha)
                .retrieve().body(CompareJson.class));
        List<DiffJson> diffs = json.diffs() == null ? List.of() : json.diffs();
        List<FileChange> changes = diffs.stream()
                .map(d -> new FileChange(d.oldPath(), d.newPath(), d.newFile(), d.renamedFile(), d.deletedFile()))
                .toList();
        boolean overflow = json.compareTimeout() || diffs.size() >= COMPARE_OVERFLOW_THRESHOLD;
        return new CompareResult(changes, overflow);
    }

    @Override
    public List<String> searchBlobPaths(long projectId, String ref, String query) {
        Set<String> paths = new LinkedHashSet<>();
        for (int page = 1; page <= MAX_SEARCH_PAGES; page++) {
            int currentPage = page;
            List<SearchBlobJson> items = call(c -> c.get()
                    .uri("/projects/{id}/search?scope=blobs&search={q}&ref={ref}&per_page={pp}&page={page}",
                            projectId, query, ref, PER_PAGE, currentPage)
                    .retrieve().body(new ParameterizedTypeReference<List<SearchBlobJson>>() {
                    }));
            if (items == null || items.isEmpty()) {
                break;
            }
            items.forEach(item -> paths.add(item.path() != null ? item.path() : item.filename()));
            if (items.size() < PER_PAGE) {
                break;
            }
        }
        return new ArrayList<>(paths);
    }

    @Override
    public List<String> listFilePaths(long projectId, String ref) {
        return treeFiles(projectId, ref, "", true);
    }

    @Override
    public List<String> listDirectoryFiles(long projectId, String ref, String directory) {
        try {
            return treeFiles(projectId, ref, directory, false);
        } catch (GitLabException e) {
            if (e.notFound()) return List.of();
            throw e;
        }
    }

    private List<String> treeFiles(long projectId, String ref, String directory, boolean recursive) {
        List<String> paths = new ArrayList<>();
        for (int page = 1; page <= MAX_TREE_PAGES; page++) {
            int currentPage = page;
            List<TreeJson> items = call(c -> c.get()
                    .uri(uri -> {
                        uri.path("/projects/{id}/repository/tree").queryParam("recursive", recursive)
                                .queryParam("ref", "{ref}").queryParam("per_page", PER_PAGE).queryParam("page", currentPage);
                        if (!directory.isEmpty()) uri.queryParam("path", "{path}");
                        return uri.build(Map.of("id", projectId, "ref", ref, "path", directory));
                    })
                    .retrieve().body(new ParameterizedTypeReference<List<TreeJson>>() {
                    }));
            if (items == null || items.isEmpty()) {
                break;
            }
            items.stream().filter(item -> "blob".equals(item.type())).forEach(item -> paths.add(item.path()));
            if (items.size() < PER_PAGE) {
                break;
            }
        }
        return paths;
    }

    @Override
    public List<MergeRequestInfo> listOpenMergeRequests(long projectId, String targetBranch) {
        List<MergeRequestInfo> result = new ArrayList<>();
        for (int page = 1; ; page++) {
            int currentPage = page;
            var items = call(c -> c.get().uri(
                            "/projects/{id}/merge_requests?state=opened&scope=all&target_branch={branch}&per_page={pp}&page={page}",
                            projectId, targetBranch, PER_PAGE, currentPage)
                    .retrieve().body(new ParameterizedTypeReference<List<MergeRequestJson>>() {}));
            if (items == null) break;
            items.stream().map(MergeRequestJson::info).forEach(result::add);
            if (items.size() < PER_PAGE) break;
        }
        return result;
    }

    @Override
    public List<String> listMergeRequestChangedPaths(long projectId, String iid) {
        var paths = new ArrayList<String>();
        for (int page = 1; ; page++) {
            int currentPage = page;
            var diffs = call(c -> c.get().uri("/projects/{id}/merge_requests/{iid}/diffs?per_page={pp}&page={page}",
                            projectId, iid, PER_PAGE, currentPage)
                    .retrieve().body(new ParameterizedTypeReference<List<DiffJson>>() {}));
            if (diffs == null) break;
            diffs.stream().filter(diff -> !diff.deletedFile()).map(DiffJson::newPath).forEach(paths::add);
            if (diffs.size() < PER_PAGE) break;
        }
        return paths;
    }

    @Override
    public MergeRequestInfo getMergeRequest(long projectId, String iid) {
        var result = call(c -> c.get().uri("/projects/{id}/merge_requests/{iid}", projectId, iid)
                .retrieve().body(MergeRequestJson.class));
        return result.info();
    }

    @Override
    public String getCommitTitle(long projectId, String sha) {
        var result = call(c -> c.get().uri("/projects/{id}/repository/commits/{sha}", projectId, sha)
                .retrieve().body(CommitJson.class));
        return result.title();
    }

    @Override
    public Optional<byte[]> getRawFile(long projectId, String filePath, String ref) {
        try {
            return Optional.ofNullable(call(c -> c.get()
                    .uri("/projects/{id}/repository/files/{path}/raw?ref={ref}", projectId, filePath, ref)
                    .retrieve().body(byte[].class)));
        } catch (GitLabException e) {
            if (e.notFound()) {
                return Optional.empty();
            }
            throw e;
        }
    }

    private <T> T call(Function<RestClient, T> request) {
        if (restClient == null) {
            throw new GitLabException(0, "GitLab 설정(GITLAB_URL, GITLAB_TOKEN)이 없습니다.");
        }
        try {
            return request.apply(restClient);
        } catch (RestClientResponseException e) {
            throw new GitLabException(e.getStatusCode().value(),
                    "GitLab API 오류 " + e.getStatusCode().value() + ": " + truncate(e.getResponseBodyAsString()), e);
        } catch (ResourceAccessException e) {
            throw new GitLabException(0, "GitLab에 연결할 수 없습니다: " + e.getMessage(), e);
        }
    }

    private static String truncate(String text) {
        return text == null ? "" : text.length() > 200 ? text.substring(0, 200) + "…" : text;
    }

    // ---- GitLab 응답 JSON (필요한 필드만) ----

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ProjectJson(
            long id,
            @JsonProperty("path_with_namespace") String pathWithNamespace,
            @JsonProperty("web_url") String webUrl,
            @JsonProperty("default_branch") String defaultBranch) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record BranchJson(CommitJson commit) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CommitJson(String id, String title) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record MergeRequestJson(String iid, String title, String state, Boolean draft,
                            @JsonProperty("work_in_progress") Boolean workInProgress,
                            @JsonProperty("source_project_id") Long sourceProjectId, String sha) {
        MergeRequestInfo info() {
            return new MergeRequestInfo(iid, title, state, Boolean.TRUE.equals(draft) || Boolean.TRUE.equals(workInProgress),
                    sourceProjectId, sha);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record CompareJson(List<DiffJson> diffs, @JsonProperty("compare_timeout") boolean compareTimeout) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record DiffJson(
            @JsonProperty("old_path") String oldPath,
            @JsonProperty("new_path") String newPath,
            @JsonProperty("new_file") boolean newFile,
            @JsonProperty("renamed_file") boolean renamedFile,
            @JsonProperty("deleted_file") boolean deletedFile) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record SearchBlobJson(String path, String filename) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record TreeJson(String path, String type) {
    }
}
