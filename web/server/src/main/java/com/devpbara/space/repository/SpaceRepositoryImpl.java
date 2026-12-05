package com.devpbara.space.repository;

import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.Space.SpecRole;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.spec.domain.SpecId;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Repository
@RequiredArgsConstructor
public class SpaceRepositoryImpl implements SpaceRepository {

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private static final TypeReference<List<SpaceBlock>> BLOCKS = new TypeReference<>() {};

    @Override
    public List<Summary> list() {
        return jdbc.sql("SELECT id, title FROM spaces ORDER BY updated_at DESC, id").query(Summary.class).list();
    }

    @Override
    public Optional<Summary> findSummary(String id) {
        return jdbc.sql("SELECT id, title FROM spaces WHERE id = :id")
                .param("id", id).query(Summary.class).optional();
    }

    @Override
    public List<Summary> findFavorites(long userId) {
        return jdbc.sql("""
                SELECT s.id, s.title
                FROM space_favorites f JOIN spaces s ON s.id = f.space_id
                WHERE f.user_id = :userId
                ORDER BY f.created_at DESC, f.space_id
                """).param("userId", userId).query(Summary.class).list();
    }

    @Override
    public void addFavorite(long userId, String spaceId) {
        jdbc.sql("""
                INSERT INTO space_favorites (user_id, space_id) VALUES (:userId, :spaceId)
                ON DUPLICATE KEY UPDATE space_id = VALUES(space_id)
                """).param("userId", userId).param("spaceId", spaceId).update();
    }

    @Override
    public void removeFavorite(long userId, String spaceId) {
        jdbc.sql("DELETE FROM space_favorites WHERE user_id = :userId AND space_id = :spaceId")
                .param("userId", userId).param("spaceId", spaceId).update();
    }

    @Override
    public Optional<Space> find(String id) {
        return find(id, false);
    }

    @Override
    public Optional<Space> findForUpdate(String id) {
        return find(id, true);
    }

    private Optional<Space> find(String id, boolean lock) {
        return jdbc.sql("SELECT id, title, blocks, revision FROM spaces WHERE id = :id" + (lock ? " FOR UPDATE" : ""))
                .param("id", id)
                .query((rs, row) -> new Space(rs.getString("id"), rs.getString("title"),
                        json.readValue(rs.getString("blocks"), BLOCKS), rs.getInt("revision")))
                .optional();
    }

    @Override
    public List<SpecRole> findRoles(String id) {
        return jdbc.sql("SELECT spec_id, role FROM space_specs WHERE space_id = :id ORDER BY spec_id, role")
                .param("id", id)
                .query((rs, row) -> new SpecRole(SpecId.of(rs.getLong("spec_id")), Space.Role.valueOf(rs.getString("role"))))
                .list();
    }

    @Override
    public List<Backlink> findBySpec(SpecId specId) {
        return jdbc.sql("""
                SELECT s.id, s.title, r.role FROM space_specs r JOIN spaces s ON s.id = r.space_id
                WHERE r.spec_id = :specId ORDER BY s.updated_at DESC, s.id, r.role
                """).param("specId", specId.value()).query(Backlink.class).list();
    }

    @Override
    public void insert(Space space, List<SpecRole> roles) {
        jdbc.sql("INSERT INTO spaces (id, title, blocks, revision) VALUES (:id, :title, :blocks, :revision)")
                .param("id", space.id()).param("title", space.title())
                .param("blocks", json.writeValueAsString(space.blocks())).param("revision", space.revision()).update();
        insertRoles(space.id(), roles);
    }

    @Override
    public boolean update(Space space, List<SpecRole> roles) {
        int updated = jdbc.sql("""
                UPDATE spaces SET title = :title, blocks = :blocks, revision = revision + 1, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = :id AND revision = :revision
                """).param("id", space.id()).param("title", space.title())
                .param("blocks", json.writeValueAsString(space.blocks())).param("revision", space.revision()).update();
        if (updated == 0) {
            return false;
        }
        jdbc.sql("DELETE FROM space_specs WHERE space_id = :id").param("id", space.id()).update();
        insertRoles(space.id(), roles);
        return true;
    }

    private void insertRoles(String id, List<SpecRole> roles) {
        for (SpecRole role : roles) {
            jdbc.sql("INSERT INTO space_specs (space_id, spec_id, role) VALUES (:id, :specId, :role)")
                    .param("id", id).param("specId", role.specId().value()).param("role", role.role().name()).update();
        }
    }
}
