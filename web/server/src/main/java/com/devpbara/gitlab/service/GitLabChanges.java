package com.devpbara.gitlab.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.gitlab.domain.ChangeReference;
import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.repository.GitLabProjectRepository;
import com.devpbara.infrastructure.gitlab.GitLabClient;
import com.devpbara.infrastructure.gitlab.GitLabClient.MergeRequestInfo;
import com.devpbara.infrastructure.gitlab.GitLabException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@RequiredArgsConstructor
public class GitLabChanges {

    private static final Logger log = LoggerFactory.getLogger(GitLabChanges.class);
    private static final long CACHE_MILLIS = 30_000;
    private static final int MAX_LINK_BYTES = 32_768;
    private static final Pattern TARGET = Pattern.compile(ChangeReference.TARGET_PATTERN);
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final GitLabProjectRepository projects;
    private final GitLabClient gitLab;
    private final Map<Long, Snapshot> cache = new ConcurrentHashMap<>();

    public record Change(String project, ChangeReference.Kind kind, String ref, String title, String url,
                         String mrState, boolean onTargetBranch) {
    }

    public record Result(List<Change> changes, boolean configured, boolean partial) {
    }

    private record Link(ChangeReference reference, Set<String> targets, boolean onTargetBranch, MergeRequestInfo review) {
    }

    private record Snapshot(String branch, long expiresAt, List<Link> links, boolean partial) {
    }

    public Result find(String target) {
        if (target == null || !TARGET.matcher(target).matches()) {
            throw BusinessException.invalidInput("SPEC 또는 Space ID를 입력하세요.");
        }
        if (!gitLab.isConfigured()) return new Result(List.of(), false, false);
        var changes = new ArrayList<Change>();
        boolean partial = false;
        for (GitLabProject project : projects.findAll()) {
            try {
                Snapshot snapshot = cache.compute(project.getId(), (id, previous) ->
                        previous != null && previous.branch().equals(project.getBranch())
                                && previous.expiresAt() > System.currentTimeMillis() ? previous : read(project));
                partial |= snapshot.partial();
                var matched = new HashSet<ChangeReference>();
                for (Link link : snapshot.links()) {
                    if (link.targets().contains(target) && matched.add(link.reference())) changes.add(describe(project, link));
                }
            } catch (GitLabException e) {
                partial = true;
                log.warn("GitLab 변경 연결 조회 실패: {} (HTTP {})", project.getPathWithNamespace(), e.status());
            }
        }
        return new Result(changes, true, partial);
    }

    private Snapshot read(GitLabProject project) {
        long projectId = project.getGitlabProjectId();
        String head = gitLab.getBranchHeadSha(projectId, project.getBranch());
        Map<ChangeReference, Link> published = new LinkedHashMap<>();
        for (String path : gitLab.listDirectoryFiles(projectId, head, ChangeReference.DIRECTORY)) {
            ChangeReference.fromPath(path).ifPresent(ref -> {
                Set<String> targets = readTargets(projectId, head, path);
                if (!targets.isEmpty()) published.put(ref, new Link(ref, targets, true, null));
            });
        }

        var reviewLinks = new ArrayList<Link>();
        boolean partial = false;
        try {
            for (MergeRequestInfo mr : gitLab.listOpenMergeRequests(projectId, project.getBranch())) {
                if (mr.sourceProjectId() == null || mr.sha() == null || mr.iid() == null
                        || !mr.iid().matches("[1-9][0-9]{0,18}")) continue;
                try {
                    readReviewLinks(projectId, mr, published, reviewLinks);
                } catch (GitLabException e) {
                    partial = true;
                }
            }
        } catch (GitLabException e) {
            partial = true;
        }

        var result = new ArrayList<>(published.values());
        result.addAll(reviewLinks);
        return new Snapshot(project.getBranch(), System.currentTimeMillis() + CACHE_MILLIS, List.copyOf(result), partial);
    }

    private void readReviewLinks(long projectId, MergeRequestInfo mr, Map<ChangeReference, Link> published,
                                 List<Link> reviewLinks) {
        var ownMr = new ChangeReference(ChangeReference.Kind.MR, mr.iid());
        var paths = new LinkedHashSet<String>();
        paths.add(ChangeReference.DIRECTORY + "/mr-" + mr.iid() + ".json");
        paths.addAll(gitLab.listMergeRequestChangedPaths(projectId, mr.iid()));
        for (String path : paths) {
            if (path == null) continue;
            ChangeReference.fromPath(path).filter(ref -> ref.equals(ownMr) || ref.kind() == ChangeReference.Kind.COMMIT)
                    .ifPresent(ref -> {
                        var targets = new HashSet<>(readTargets(mr.sourceProjectId(), mr.sha(), path));
                        Link existing = published.get(ref);
                        if (existing != null) {
                            if (ref.equals(ownMr)) published.put(ref, new Link(ref, existing.targets(), true, mr));
                            targets.removeAll(existing.targets());
                        }
                        if (!targets.isEmpty()) reviewLinks.add(new Link(ref, targets, false, mr));
                    });
        }
    }

    private Set<String> readTargets(long projectId, String sha, String path) {
        return gitLab.getRawFile(projectId, path, sha).map(bytes -> {
            var targets = new HashSet<String>();
            if (bytes.length > MAX_LINK_BYTES) return targets;
            try {
                JsonNode root = JSON.readTree(bytes);
                if (root == null || !root.path("version").isIntegralNumber() || root.path("version").intValue() != 1
                        || !root.path("targets").isArray()) return targets;
                for (JsonNode entry : root.path("targets")) {
                    if (entry.isString() && TARGET.matcher(entry.asString()).matches()) targets.add(entry.asString());
                }
            } catch (tools.jackson.core.JacksonException e) {
                log.debug("올바르지 않은 변경 연결 파일: {} {}", projectId, path);
            }
            return targets;
        }).orElseGet(HashSet::new);
    }

    private Change describe(GitLabProject project, Link link) {
        var ref = link.reference();
        String state = null;
        String title = null;
        String baseUrl = project.getWebUrl();
        try {
            if (ref.kind() == ChangeReference.Kind.MR) {
                MergeRequestInfo mr = link.review() != null ? link.review() : gitLab.getMergeRequest(project.getGitlabProjectId(), ref.ref());
                title = mr.title();
                state = "opened".equals(mr.state()) && mr.draft() ? "draft" : mr.state();
            } else {
                long sourceProject = link.review() == null ? project.getGitlabProjectId() : link.review().sourceProjectId();
                if (sourceProject != project.getGitlabProjectId()) {
                    baseUrl = gitLab.getProject(Long.toString(sourceProject)).webUrl();
                }
                title = gitLab.getCommitTitle(sourceProject, ref.ref());
            }
        } catch (GitLabException e) {
            // GitLab에서 더 이상 찾을 수 없는 커밋·MR도 저장소에 남은 참조로는 표시한다.
        }
        String url = baseUrl.replaceFirst("/+$", "") + ref.webPath();
        return new Change(project.getPathWithNamespace(), ref.kind(), ref.ref(), title, url, state, link.onTargetBranch());
    }
}
