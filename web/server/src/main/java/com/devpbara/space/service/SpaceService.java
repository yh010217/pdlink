package com.devpbara.space.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.Space.SpecRole;
import com.devpbara.space.repository.SpaceRepository;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.repository.SpecRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SpaceService {

    private final SpaceRepository spaces;
    private final SpecRepository specs;

    public record Detail(Space space, List<SpecRole> roles) {
    }

    public List<SpaceRepository.Summary> list() {
        return spaces.list();
    }

    public List<SpaceRepository.Summary> favorites(long userId) {
        return spaces.findFavorites(userId);
    }

    @Transactional
    public SpaceRepository.Summary addFavorite(long userId, String id) {
        SpaceRepository.Summary space = spaces.findSummary(id).orElseThrow(() -> notFound(id));
        spaces.addFavorite(userId, space.id());
        return space;
    }

    @Transactional
    public void removeFavorite(long userId, String id) {
        spaces.removeFavorite(userId, id);
    }

    public List<SpaceRepository.Backlink> backlinks(SpecId specId) {
        return spaces.findBySpec(specId);
    }

    @Transactional(readOnly = true)
    public Detail find(String id) {
        return new Detail(spaces.find(id).orElseThrow(() -> notFound(id)), spaces.findRoles(id));
    }

    @Transactional
    public Detail create(Space space, List<SpecRole> requestedRoles) {
        List<SpecRole> roles = validateRoles(requestedRoles);
        spaces.insert(space, roles);
        return new Detail(space, roles);
    }

    @Transactional
    public Detail update(Space space, List<SpecRole> requestedRoles) {
        Space previous = spaces.findForUpdate(space.id()).orElseThrow(() -> notFound(space.id()));
        if (previous.revision() != space.revision()) {
            throw new BusinessException(ErrorCode.CONFLICT, "다른 곳에서 Space를 수정했습니다. 새로 열어 변경 내용을 확인하세요.");
        }
        previous.validateChangesTo(space);
        List<SpecRole> roles = validateRoles(requestedRoles);
        if (!spaces.update(space, roles)) {
            throw new BusinessException(ErrorCode.CONFLICT, "다른 곳에서 Space를 수정했습니다. 새로 열어 변경 내용을 확인하세요.");
        }
        return new Detail(space.nextRevision(), roles);
    }

    private List<SpecRole> validateRoles(List<SpecRole> roles) {
        for (SpecId id : roles.stream().map(SpecRole::specId).distinct().toList()) {
            if (specs.findById(id).isEmpty()) {
                throw new BusinessException(ErrorCode.SPEC_NOT_FOUND, "스펙이 없습니다: " + id);
            }
        }
        return roles.stream().distinct().toList();
    }

    private static BusinessException notFound(String id) {
        return new BusinessException(ErrorCode.NOT_FOUND, "Space를 찾을 수 없습니다: " + id);
    }
}
