package com.devpbara.space.repository;

import com.devpbara.space.domain.SpaceDiscussion;
import com.devpbara.space.domain.SpaceDiscussion.Comment;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class SpaceDiscussionRepositoryImpl implements SpaceDiscussionRepository {

    private static final String DISCUSSION_COLUMNS = "id, block_id, anchor_excerpt, created_at, resolved_at";
    private static final String COMMENT_QUERY = """
            SELECT c.id, c.discussion_id, c.author_id, u.display_name, c.body, c.created_at, c.edited_at, c.deleted_at
            FROM space_comments c
            JOIN space_discussions d ON d.id = c.discussion_id
            LEFT JOIN users u ON u.id = c.author_id
            WHERE d.space_id = :spaceId
            """;

    private final JdbcClient jdbc;

    @Override
    public List<SpaceDiscussion> list(String spaceId) {
        return jdbc.sql("SELECT " + DISCUSSION_COLUMNS
                        + " FROM space_discussions WHERE space_id = :spaceId ORDER BY created_at, id")
                .param("spaceId", spaceId).query(this::discussion).list();
    }

    @Override
    public List<Comment> listComments(String spaceId) {
        return jdbc.sql(COMMENT_QUERY + " ORDER BY c.seq")
                .param("spaceId", spaceId).query(this::comment).list();
    }

    @Override
    public Optional<SpaceDiscussion> findForUpdate(String spaceId, UUID id) {
        return jdbc.sql("SELECT " + DISCUSSION_COLUMNS
                        + " FROM space_discussions WHERE space_id = :spaceId AND id = :id FOR UPDATE")
                .param("spaceId", spaceId).param("id", id.toString()).query(this::discussion).optional();
    }

    @Override
    public Optional<Comment> findCommentForUpdate(String spaceId, UUID discussionId, UUID id) {
        return jdbc.sql(COMMENT_QUERY + " AND c.discussion_id = :discussionId AND c.id = :id FOR UPDATE")
                .param("spaceId", spaceId).param("discussionId", discussionId.toString()).param("id", id.toString())
                .query(this::comment).optional();
    }

    @Override
    public void insert(String spaceId, UUID id, UUID blockId, String anchorExcerpt) {
        jdbc.sql("""
                INSERT INTO space_discussions (space_id, id, block_id, anchor_excerpt)
                VALUES (:spaceId, :id, :blockId, :anchorExcerpt)
                """)
                .param("spaceId", spaceId).param("id", id.toString())
                .param("blockId", blockId == null ? null : blockId.toString()).param("anchorExcerpt", anchorExcerpt)
                .update();
    }

    @Override
    public void insertComment(UUID discussionId, UUID id, long authorId, String body) {
        jdbc.sql("""
                INSERT INTO space_comments (discussion_id, id, author_id, body)
                VALUES (:discussionId, :id, :authorId, :body)
                """)
                .param("discussionId", discussionId.toString()).param("id", id.toString())
                .param("authorId", authorId).param("body", body).update();
    }

    @Override
    public void setResolved(UUID id, boolean resolved) {
        jdbc.sql("""
                UPDATE space_discussions
                SET resolved_at = CASE WHEN :resolved THEN COALESCE(resolved_at, CURRENT_TIMESTAMP(6)) ELSE NULL END
                WHERE id = :id
                """)
                .param("resolved", resolved).param("id", id.toString()).update();
    }

    @Override
    public void editComment(UUID id, String body) {
        jdbc.sql("UPDATE space_comments SET body = :body, edited_at = CURRENT_TIMESTAMP(6) WHERE id = :id")
                .param("body", body).param("id", id.toString()).update();
    }

    @Override
    public void deleteComment(UUID id) {
        jdbc.sql("UPDATE space_comments SET body = '', deleted_at = CURRENT_TIMESTAMP(6) WHERE id = :id")
                .param("id", id.toString()).update();
    }

    private SpaceDiscussion discussion(ResultSet rs, int row) throws SQLException {
        String blockId = rs.getString("block_id");
        return new SpaceDiscussion(UUID.fromString(rs.getString("id")),
                blockId == null ? null : UUID.fromString(blockId), rs.getString("anchor_excerpt"),
                rs.getObject("created_at", LocalDateTime.class), rs.getObject("resolved_at", LocalDateTime.class));
    }

    private Comment comment(ResultSet rs, int row) throws SQLException {
        return new Comment(UUID.fromString(rs.getString("id")), UUID.fromString(rs.getString("discussion_id")),
                rs.getObject("author_id", Long.class), rs.getString("display_name"), rs.getString("body"),
                rs.getObject("created_at", LocalDateTime.class), rs.getObject("edited_at", LocalDateTime.class),
                rs.getObject("deleted_at", LocalDateTime.class));
    }
}
