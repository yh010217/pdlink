package com.devpbara.infrastructure.gitlab;

import java.util.List;
import java.util.Optional;

/** GitLab REST API (v4) 중 Step 3에 필요한 기능. 구현 기술을 Service에서 숨긴다. */
public interface GitLabClient {

    /** url·token 설정 여부. false면 다른 메서드는 {@link GitLabException}. */
    boolean isConfigured();

    /** @param idOrPath 숫자 id 또는 `group/project` 경로 */
    GitLabProjectInfo getProject(String idOrPath);

    /** 브랜치 최신 커밋 SHA */
    String getBranchHeadSha(long projectId, String branch);

    /** from → to 사이 바뀐 파일 */
    CompareResult compare(long projectId, String fromSha, String toSha);

    /** 프로젝트 코드 검색(blob)으로 query가 들어 있는 파일 경로들 (중복 제거) */
    List<String> searchBlobPaths(long projectId, String ref, String query);

    /** ref 기준 모든 파일 경로 (검색을 쓸 수 없을 때 대체용) */
    List<String> listFilePaths(long projectId, String ref);

    List<String> listDirectoryFiles(long projectId, String ref, String directory);

    List<MergeRequestInfo> listOpenMergeRequests(long projectId, String targetBranch);

    List<String> listMergeRequestChangedPaths(long projectId, String iid);

    MergeRequestInfo getMergeRequest(long projectId, String iid);

    String getCommitTitle(long projectId, String sha);

    /** 파일 원문. 없으면 empty */
    Optional<byte[]> getRawFile(long projectId, String filePath, String ref);

    record GitLabProjectInfo(long id, String pathWithNamespace, String webUrl, String defaultBranch) {
    }

    record MergeRequestInfo(String iid, String title, String state, boolean draft, Long sourceProjectId, String sha) {
    }

    /**
     * @param overflow 변경이 너무 많거나 비교 시간 초과 — 전체 스캔으로 대체해야 함
     */
    record CompareResult(List<FileChange> changes, boolean overflow) {
    }

    record FileChange(String oldPath, String newPath, boolean newFile, boolean renamedFile, boolean deletedFile) {
    }
}
