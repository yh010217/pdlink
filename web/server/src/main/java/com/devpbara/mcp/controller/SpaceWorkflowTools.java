package com.devpbara.mcp.controller;

import com.devpbara.common.config.AppProperties;
import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.gitlab.service.GitLabChanges;
import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.dto.SpaceRequests;
import com.devpbara.space.dto.SpaceResponses;
import com.devpbara.space.mapper.SpaceMarkdown;
import com.devpbara.space.service.SpaceService;
import com.devpbara.spec.domain.SpecId;
import io.modelcontextprotocol.common.McpTransportContext;
import jakarta.validation.Validator;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.ai.mcp.server.enabled", havingValue = "true")
public class SpaceWorkflowTools {

    private static final int PAGE_SIZE = 30;

    private final SpaceService spaces;
    private final GitLabChanges gitLabChanges;
    private final AppProperties properties;
    private final Validator validator;

    @McpTool(name = "list_spaces", description = "Find Spaces by title or SPEC role, up to 30 at a time.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public SpacePage listSpaces(
            @McpToolParam(description = "Case-insensitive title substring", required = false) String query,
            @McpToolParam(description = "Only Spaces with an explicit role for this SPEC", required = false) String specId,
            @McpToolParam(description = "Offset returned as nextOffset, defaults to 0", required = false) Integer offset) {
        int start = offset == null ? 0 : offset;
        if (start < 0) throw BusinessException.invalidInput("offset은 0 이상이어야 합니다.");
        String title = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        Stream<SpaceSummary> results = specId == null ? spaces.list().stream()
                .map(space -> new SpaceSummary(space.id(), space.title(), url(space.id()), List.of()))
                : spacesForSpec(SpecId.parse(specId));
        List<SpaceSummary> page = results.filter(space -> space.title().toLowerCase(Locale.ROOT).contains(title))
                .skip(start).limit(PAGE_SIZE + 1).toList();
        if (page.size() <= PAGE_SIZE) return new SpacePage(page, null);
        return new SpacePage(page.subList(0, PAGE_SIZE), start + PAGE_SIZE);
    }

    @McpTool(name = "get_space", description = "Read saved blocks with their IDs, exported Markdown, explicit SPEC roles, revision and shared URL.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public SpaceResult getSpace(@McpToolParam(description = "Space ID, SPACE-<UUID>") String spaceId) {
        return result(spaces.find(spaceId));
    }

    @McpTool(name = "list_related_changes",
            description = "Read GitLab changes directly linked to one SPEC or Space. For a SPEC's related Spaces, use list_spaces and query each relevant Space separately. Local or unpushed commits are not available.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = true))
    public GitLabChanges.Result listRelatedChanges(
            @McpToolParam(description = "SPEC-n or SPACE-<UUID>") String target) {
        return gitLabChanges.find(target);
    }

    @McpTool(name = "create_space", description = "Save new Space blocks or import a Markdown body, with explicit SPEC roles.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public SpaceResult createSpace(
            McpTransportContext context,
            @McpToolParam(description = "Title, body (Markdown) or blocks, and roles [{specId, role: REFERENCE or IMPLEMENTATION}]. Use [[spec:SPEC-12|label]] for a link, ![[spec:SPEC-12]] on its own line for a card.")
            SpaceRequests.Input input) {
        validateWrite(context, input);
        return result(spaces.create(input.forCreate(), input.specRoles()));
    }

    @McpTool(name = "update_space",
            description = "Save title, edited blocks and roles with the revision from get_space. Preserve existing block IDs to keep comments attached; give new blocks new IDs. Do not send an exported Markdown body.",
            annotations = @McpTool.McpAnnotations(destructiveHint = true, openWorldHint = false))
    public SpaceResult updateSpace(
            McpTransportContext context,
            @McpToolParam(description = "Space ID, SPACE-<UUID>") String spaceId,
            @McpToolParam(description = "Full title, blocks (with IDs), roles and expected revision") SpaceRequests.Input input) {
        validateWrite(context, input);
        return result(spaces.update(input.forUpdate(spaceId), input.specRoles()));
    }

    @McpTool(name = "parse_space_markdown", description = "Convert Markdown to new draft blocks with IDs. Use the result for new blocks only; preserve IDs of existing blocks when editing.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public List<SpaceBlock> parseSpaceMarkdown(@McpToolParam(description = "Markdown to convert") String markdown) {
        if (markdown == null) throw BusinessException.invalidInput("Markdown이 필요합니다.");
        return SpaceMarkdown.parse(markdown);
    }

    private Stream<SpaceSummary> spacesForSpec(SpecId specId) {
        var matches = new LinkedHashMap<String, SpaceSummary>();
        for (var backlink : spaces.backlinks(specId)) {
            var summary = matches.computeIfAbsent(backlink.id(), id ->
                    new SpaceSummary(id, backlink.title(), url(id), new ArrayList<>()));
            summary.roles().add(backlink.role());
        }
        return matches.values().stream();
    }

    private void validateWrite(McpTransportContext context, SpaceRequests.Input input) {
        if (!(context.get(McpTransportConfig.USER_ID) instanceof Long)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        if (input == null) throw BusinessException.invalidInput("Space의 입력이 필요합니다.");
        var violations = validator.validate(input);
        if (!violations.isEmpty()) {
            var violation = violations.iterator().next();
            throw BusinessException.invalidInput(violation.getPropertyPath() + ": " + violation.getMessage());
        }
    }

    private SpaceResult result(SpaceService.Detail detail) {
        return new SpaceResult(SpaceResponses.Detail.from(detail), url(detail.space().id()));
    }

    private String url(String id) {
        return properties.publicBaseUrl() + "/spaces/" + id;
    }

    public record SpacePage(List<SpaceSummary> spaces, Integer nextOffset) {
    }

    public record SpaceSummary(String id, String title, String url, List<Space.Role> roles) {
    }

    public record SpaceResult(SpaceResponses.Detail space, String url) {
    }
}
