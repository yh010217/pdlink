package com.devpbara.space.repository;

import com.devpbara.space.domain.SpaceDiscussion;
import com.devpbara.space.domain.SpaceDiscussion.Comment;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpaceDiscussionRepository {

    List<SpaceDiscussion> list(String spaceId);

    List<Comment> listComments(String spaceId);

    Optional<SpaceDiscussion> findForUpdate(String spaceId, UUID id);

    Optional<Comment> findCommentForUpdate(String spaceId, UUID discussionId, UUID id);

    void insert(String spaceId, UUID id, UUID blockId, String anchorExcerpt);

    void insertComment(UUID discussionId, UUID id, long authorId, String body);

    void setResolved(UUID id, boolean resolved);

    void editComment(UUID id, String body);

    void deleteComment(UUID id);
}
