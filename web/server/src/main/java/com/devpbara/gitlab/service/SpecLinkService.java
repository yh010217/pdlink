package com.devpbara.gitlab.service;

import com.devpbara.gitlab.repository.SpecLinkRepository;
import com.devpbara.gitlab.repository.SpecLinkView;
import com.devpbara.spec.domain.SpecId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 스펙에 연결된 코드 조회 (T3-04).
 * 스펙 존재 여부는 확인하지 않는다 — 없는/삭제된 스펙을 참조하는 코드도 보여줄 수 있게.
 */
@Service
@RequiredArgsConstructor
public class SpecLinkService {

    private final SpecLinkRepository linkRepository;

    @Transactional(readOnly = true)
    public List<SpecLinkView> findLinks(SpecId specId) {
        return linkRepository.findBySpecNumber(specId.value());
    }
}
