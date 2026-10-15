package com.devpbara.gitlab.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpecLinkJpaRepository extends JpaRepository<SpecLinkJpaEntity, Long> {

    @Modifying
    @Query("delete from SpecLinkJpaEntity l where l.projectId = :projectId and l.filePath = :filePath")
    int deleteFile(@Param("projectId") Long projectId, @Param("filePath") String filePath);

    @Modifying
    @Query("delete from SpecLinkJpaEntity l where l.projectId = :projectId")
    int deleteProject(@Param("projectId") Long projectId);

    long countByProjectId(Long projectId);

    @Query("""
            select new com.devpbara.gitlab.repository.SpecLinkView(
                p.pathWithNamespace, p.webUrl, l.filePath, l.lineNumber, l.commitSha, l.lineText, l.scannedAt)
            from SpecLinkJpaEntity l, GitLabProjectJpaEntity p
            where p.id = l.projectId and l.specId = :specId
            order by p.pathWithNamespace, l.filePath, l.lineNumber
            """)
    List<SpecLinkView> findViewsBySpecId(@Param("specId") long specId);
}
