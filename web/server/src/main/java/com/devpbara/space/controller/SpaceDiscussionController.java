package com.devpbara.space.controller;

import com.devpbara.common.security.LoginUser;
import com.devpbara.space.service.SpaceDiscussionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/spaces/{spaceId}/discussions")
@RequiredArgsConstructor
public class SpaceDiscussionController {

    private final SpaceDiscussionService discussions;

    public record NewDiscussion(UUID blockId, @NotBlank @Size(max = 4000) String body) {}
    public record Message(@NotBlank @Size(max = 4000) String body) {}
    public record Resolution(@NotNull Boolean resolved) {}
    public record Created(UUID id) {}
    public record CommentResponse(UUID id, String author, boolean mine, String body,
                                  LocalDateTime createdAt, boolean edited, boolean deleted) {}
    public record DiscussionResponse(UUID id, UUID blockId, String anchorExcerpt, boolean detached,
                                     boolean resolved, List<CommentResponse> comments) {}

    @GetMapping
    public List<DiscussionResponse> list(@PathVariable String spaceId, @AuthenticationPrincipal Jwt jwt) {
        long userId = LoginUser.from(jwt).id();
        return discussions.list(spaceId).stream().map(detail -> {
            var thread = detail.discussion();
            var comments = detail.comments().stream().map(comment -> new CommentResponse(
                    comment.id(), comment.authorName(), comment.authorId() != null && comment.authorId() == userId,
                    comment.body(), comment.createdAt(), comment.editedAt() != null, comment.deletedAt() != null)).toList();
            return new DiscussionResponse(thread.id(), thread.blockId(), thread.anchorExcerpt(), detail.detached(),
                    thread.resolvedAt() != null, comments);
        }).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Created create(@PathVariable String spaceId, @AuthenticationPrincipal Jwt jwt,
                          @Valid @RequestBody NewDiscussion input) {
        return new Created(discussions.create(spaceId, input.blockId(), LoginUser.from(jwt).id(), input.body()));
    }

    @PostMapping("/{discussionId}/comments")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reply(@PathVariable String spaceId, @PathVariable UUID discussionId, @AuthenticationPrincipal Jwt jwt,
                      @Valid @RequestBody Message input) {
        discussions.reply(spaceId, discussionId, LoginUser.from(jwt).id(), input.body());
    }

    @PatchMapping("/{discussionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resolve(@PathVariable String spaceId, @PathVariable UUID discussionId,
                        @Valid @RequestBody Resolution input) {
        discussions.setResolved(spaceId, discussionId, input.resolved());
    }

    @PatchMapping("/{discussionId}/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void edit(@PathVariable String spaceId, @PathVariable UUID discussionId, @PathVariable UUID commentId,
                     @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Message input) {
        discussions.edit(spaceId, discussionId, commentId, LoginUser.from(jwt).id(), input.body());
    }

    @DeleteMapping("/{discussionId}/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String spaceId, @PathVariable UUID discussionId, @PathVariable UUID commentId,
                       @AuthenticationPrincipal Jwt jwt) {
        discussions.delete(spaceId, discussionId, commentId, LoginUser.from(jwt).id());
    }
}
