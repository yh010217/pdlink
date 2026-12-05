package com.devpbara.space.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import java.time.LocalDateTime;
import java.util.UUID;

public record SpaceDiscussion(UUID id, UUID blockId, String anchorExcerpt,
                              LocalDateTime createdAt, LocalDateTime resolvedAt) {

    public void assertOpen() {
        if (resolvedAt != null) {
            throw new BusinessException(ErrorCode.CONFLICT, "해결한 스레드에 답글을 달려면 다시 열어 주세요.");
        }
    }

    public record Comment(UUID id, UUID discussionId, Long authorId, String authorName, String body,
                          LocalDateTime createdAt, LocalDateTime editedAt, LocalDateTime deletedAt) {

        public void assertEditable(long userId) {
            if (authorId == null || authorId != userId) {
                throw new BusinessException(ErrorCode.FORBIDDEN, "본인이 쓴 댓글만 수정하거나 삭제할 수 있습니다.");
            }
            if (deletedAt != null) {
                throw new BusinessException(ErrorCode.NOT_FOUND, "이미 삭제된 댓글입니다.");
            }
        }
    }
}
