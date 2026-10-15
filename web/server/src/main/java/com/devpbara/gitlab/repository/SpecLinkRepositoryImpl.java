package com.devpbara.gitlab.repository;

import com.devpbara.gitlab.domain.SpecLink;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class SpecLinkRepositoryImpl implements SpecLinkRepository {

    private final SpecLinkJpaRepository jpaRepository;
    private final Clock clock;

    @Override
    @Transactional
    public void replaceFile(Long projectId, String filePath, List<SpecLink> links) {
        jpaRepository.deleteFile(projectId, filePath);
        insert(projectId, links);
    }

    @Override
    @Transactional
    public void deleteFile(Long projectId, String filePath) {
        jpaRepository.deleteFile(projectId, filePath);
    }

    @Override
    @Transactional
    public void replaceProject(Long projectId, List<SpecLink> links) {
        jpaRepository.deleteProject(projectId);
        insert(projectId, links);
    }

    @Override
    public long countByProject(Long projectId) {
        return jpaRepository.countByProjectId(projectId);
    }

    @Override
    public List<SpecLinkView> findBySpecNumber(long specNumber) {
        return jpaRepository.findViewsBySpecId(specNumber);
    }

    private void insert(Long projectId, List<SpecLink> links) {
        if (links.isEmpty()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);
        jpaRepository.saveAll(links.stream()
                .map(l -> new SpecLinkJpaEntity(projectId, l.specNumber(), l.filePath(), l.lineNumber(),
                        l.commitSha(), l.lineText(), now))
                .toList());
    }
}
