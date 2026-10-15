package com.devpbara.gitlab.service;

import com.devpbara.gitlab.domain.GitLabProject;
import com.devpbara.gitlab.domain.ScannableFile;
import com.devpbara.gitlab.domain.SpecCommentParser;
import com.devpbara.gitlab.domain.SpecLink;
import com.devpbara.gitlab.repository.GitLabProjectRepository;
import com.devpbara.gitlab.repository.SpecLinkRepository;
import com.devpbara.infrastructure.gitlab.GitLabClient;
import com.devpbara.infrastructure.gitlab.GitLabClient.CompareResult;
import com.devpbara.infrastructure.gitlab.GitLabClient.FileChange;
import com.devpbara.infrastructure.gitlab.GitLabException;
import com.devpbara.infrastructure.gitlab.GitLabProperties;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * GitLab 파일을 읽어 `@spec` 주석 위치를 저장한다 (T3-03, C-25). {@link GitLabScanQueue}의 단일 스레드에서만 실행.
 *
 * <ul>
 *   <li>전체 스캔: 프로젝트 코드 검색으로 "@spec"이 든 파일 → 원문 읽기 → 프로젝트 링크 전체 교체</li>
 *   <li>증분 스캔: 마지막 스캔 커밋 → 새 커밋 compare로 바뀐 파일만 다시 읽기</li>
 * </ul>
 * 트랜잭션은 저장 단위(Repository)로만 — GitLab 호출 동안 DB 커넥션을 잡지 않는다.
 */
@Service
@RequiredArgsConstructor
public class GitLabScanService {

    private static final Logger log = LoggerFactory.getLogger(GitLabScanService.class);
    private static final String SEARCH_KEYWORD = "@spec";

    private final GitLabClient gitLabClient;
    private final GitLabProperties properties;
    private final GitLabProjectRepository projectRepository;
    private final SpecLinkRepository linkRepository;
    private final Clock clock;

    /** 브랜치 최신 커밋 기준 전체 스캔. commitSha가 null이면 GitLab에서 조회 */
    public void scanFull(Long projectId, String commitSha) {
        GitLabProject project = start(projectId);
        if (project == null) {
            return;
        }
        try {
            String sha = commitSha != null ? commitSha : gitLabClient.getBranchHeadSha(project.getGitlabProjectId(),
                    project.getBranch());
            List<String> candidates = findCandidates(project, sha);
            List<SpecLink> links = new ArrayList<>();
            for (String path : candidates) {
                links.addAll(scanFile(project, path, sha));
            }
            linkRepository.replaceProject(project.getId(), links);
            finish(project, sha, "전체 스캔: 파일 " + candidates.size() + "개 확인, 링크 " + links.size() + "개");
        } catch (RuntimeException e) {
            fail(project, e);
        }
    }

    /** Push(after) 반영. 이전 스캔이 없거나 변경이 너무 많으면 전체 스캔으로 대체 */
    public void scanPush(Long projectId, String afterSha) {
        GitLabProject current = projectRepository.findById(projectId).orElse(null);
        if (current == null) {
            return;
        }
        if (!current.canScanIncrementally()) {
            scanFull(projectId, afterSha);
            return;
        }
        if (afterSha.equals(current.getLastScannedSha())) {
            return;
        }
        GitLabProject project = start(projectId);
        try {
            CompareResult compare = gitLabClient.compare(project.getGitlabProjectId(), project.getLastScannedSha(),
                    afterSha);
            if (compare.overflow()) {
                log.info("[gitlab] {} 변경이 많아 전체 스캔으로 대체", project.getPathWithNamespace());
                scanFull(projectId, afterSha);
                return;
            }
            int linkCount = 0;
            for (FileChange change : compare.changes()) {
                if (change.deletedFile() || change.renamedFile()) {
                    linkRepository.deleteFile(project.getId(), change.oldPath());
                }
                if (!change.deletedFile()) {
                    List<SpecLink> links = scanFile(project, change.newPath(), afterSha);
                    linkRepository.replaceFile(project.getId(), change.newPath(), links);
                    linkCount += links.size();
                }
            }
            finish(project, afterSha, "증분 스캔: 바뀐 파일 " + compare.changes().size() + "개, 링크 " + linkCount + "개");
        } catch (RuntimeException e) {
            fail(project, e);
        }
    }

    /** "@spec"이 들어 있을 만한 파일. 코드 검색을 못 쓰면 전체 파일 목록으로 대체 */
    private List<String> findCandidates(GitLabProject project, String sha) {
        long id = project.getGitlabProjectId();
        try {
            return gitLabClient.searchBlobPaths(id, project.getBranch(), SEARCH_KEYWORD).stream()
                    .filter(ScannableFile::byPath)
                    .toList();
        } catch (GitLabException e) {
            log.warn("[gitlab] {} 코드 검색 실패 → 전체 파일 순회로 대체: {}", project.getPathWithNamespace(), e.getMessage());
            return gitLabClient.listFilePaths(id, sha).stream().filter(ScannableFile::byPath).toList();
        }
    }

    /** 파일 하나를 읽어 링크 추출. 없거나·크거나·바이너리면 빈 목록 */
    private List<SpecLink> scanFile(GitLabProject project, String path, String sha) {
        if (!ScannableFile.byPath(path)) {
            return List.of();
        }
        Optional<byte[]> raw = gitLabClient.getRawFile(project.getGitlabProjectId(), path, sha);
        if (raw.isEmpty() || raw.get().length > properties.maxFileBytes() || ScannableFile.looksBinary(raw.get())) {
            return List.of();
        }
        String text = new String(raw.get(), StandardCharsets.UTF_8);
        if (!text.contains(SEARCH_KEYWORD)) {
            return List.of();
        }
        return SpecCommentParser.parse(text).stream().map(found -> SpecLink.of(found, path, sha)).toList();
    }

    private GitLabProject start(Long projectId) {
        GitLabProject project = projectRepository.findById(projectId).orElse(null);
        if (project == null) {
            return null;
        }
        project.startScan(LocalDateTime.now(clock));
        return projectRepository.save(project);
    }

    private void finish(GitLabProject project, String sha, String message) {
        GitLabProject latest = projectRepository.findById(project.getId()).orElse(project);
        latest.finishScan(sha, message, LocalDateTime.now(clock));
        projectRepository.save(latest);
        log.info("[gitlab] {} {}", project.getPathWithNamespace(), message);
    }

    private void fail(GitLabProject project, RuntimeException e) {
        log.warn("[gitlab] {} 스캔 실패", project.getPathWithNamespace(), e);
        GitLabProject latest = projectRepository.findById(project.getId()).orElse(project);
        latest.failScan(e.getMessage(), LocalDateTime.now(clock));
        projectRepository.save(latest);
    }
}
