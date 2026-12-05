package com.devpbara.space.repository;

import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.Space.SpecRole;
import com.devpbara.spec.domain.SpecId;
import java.util.List;
import java.util.Optional;

public interface SpaceRepository {

    record Summary(String id, String title) {
    }

    record Backlink(String id, String title, Space.Role role) {
    }

    List<Summary> list();

    Optional<Summary> findSummary(String id);

    List<Summary> findFavorites(long userId);

    void addFavorite(long userId, String spaceId);

    void removeFavorite(long userId, String spaceId);

    Optional<Space> find(String id);

    Optional<Space> findForUpdate(String id);

    List<SpecRole> findRoles(String id);

    List<Backlink> findBySpec(SpecId specId);

    void insert(Space space, List<SpecRole> roles);

    boolean update(Space space, List<SpecRole> roles);
}
