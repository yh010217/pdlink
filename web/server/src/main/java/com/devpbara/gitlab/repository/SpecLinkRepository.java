package com.devpbara.gitlab.repository;

import com.devpbara.gitlab.domain.SpecLink;
import java.util.List;

public interface SpecLinkRepository {

    /** 한 파일의 링크를 통째로 교체 (빈 목록이면 삭제만) */
    void replaceFile(Long projectId, String filePath, List<SpecLink> links);

    void deleteFile(Long projectId, String filePath);

    /** 프로젝트의 링크를 통째로 교체 (전체 스캔 결과) */
    void replaceProject(Long projectId, List<SpecLink> links);

    long countByProject(Long projectId);

    /** SPEC-n의 n으로 연결된 코드 조회 */
    List<SpecLinkView> findBySpecNumber(long specNumber);
}
