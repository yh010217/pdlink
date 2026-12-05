package com.devpbara.space.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.domain.SpaceDiscussion;
import com.devpbara.space.domain.SpaceDiscussion.Comment;
import com.devpbara.space.repository.SpaceDiscussionRepository;
import com.devpbara.space.repository.SpaceRepository;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SpaceDiscussionService {

    public record Detail(SpaceDiscussion discussion, boolean detached, List<Comment> comments) {
    }

    private final SpaceRepository spaces;
    private final SpaceDiscussionRepository discussions;

    @Transactional(readOnly = true)
    public List<Detail> list(String spaceId) {
        var space = spaces.find(spaceId).orElseThrow(() -> spaceNotFound(spaceId));
        var blockIds = space.blocks().stream().map(SpaceBlock::id).collect(Collectors.toSet());
        var threads = discussions.list(spaceId);
        var comments = discussions.listComments(spaceId).stream().collect(Collectors.groupingBy(Comment::discussionId));
        return threads.stream().map(thread -> new Detail(thread,
                thread.blockId() != null && !blockIds.contains(thread.blockId()),
                comments.getOrDefault(thread.id(), List.of()))).toList();
    }

    @Transactional
    public UUID create(String spaceId, UUID blockId, long userId, String body) {
        // Validate the target against the same locked row used by a body update.
        var space = spaces.findForUpdate(spaceId).orElseThrow(() -> spaceNotFound(spaceId));
        String excerpt = blockId == null ? null : space.blocks().stream()
                .filter(block -> blockId.equals(block.id())).findFirst().map(SpaceBlock::discussionExcerpt)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "댓글을 달 블록이 사라졌습니다."));
        UUID discussionId = UUID.randomUUID();
        discussions.insert(space.id(), discussionId, blockId, excerpt);
        discussions.insertComment(discussionId, UUID.randomUUID(), userId, body.strip());
        return discussionId;
    }

    @Transactional
    public void reply(String spaceId, UUID discussionId, long userId, String body) {
        SpaceDiscussion thread = findThread(spaceId, discussionId);
        thread.assertOpen();
        discussions.insertComment(thread.id(), UUID.randomUUID(), userId, body.strip());
    }

    @Transactional
    public void setResolved(String spaceId, UUID discussionId, boolean resolved) {
        findThread(spaceId, discussionId);
        discussions.setResolved(discussionId, resolved);
    }

    @Transactional
    public void edit(String spaceId, UUID discussionId, UUID commentId, long userId, String body) {
        findComment(spaceId, discussionId, commentId).assertEditable(userId);
        discussions.editComment(commentId, body.strip());
    }

    @Transactional
    public void delete(String spaceId, UUID discussionId, UUID commentId, long userId) {
        findComment(spaceId, discussionId, commentId).assertEditable(userId);
        discussions.deleteComment(commentId);
    }

    private static BusinessException spaceNotFound(String spaceId) {
        return new BusinessException(ErrorCode.NOT_FOUND, "Space를 찾을 수 없습니다: " + spaceId);
    }

    private SpaceDiscussion findThread(String spaceId, UUID discussionId) {
        return discussions.findForUpdate(spaceId, discussionId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "스레드를 찾을 수 없습니다."));
    }

    private Comment findComment(String spaceId, UUID discussionId, UUID commentId) {
        // Keep lock order the same as replying/resolving.
        findThread(spaceId, discussionId);
        return discussions.findCommentForUpdate(spaceId, discussionId, commentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "댓글을 찾을 수 없습니다."));
    }
}
