package com.devpbara.mcp.controller;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.service.DocumentSearchService;
import com.devpbara.document.service.DocumentSearchService.Coverage;
import com.devpbara.document.service.DocumentSearchService.SearchResult;
import com.devpbara.document.service.DocumentService;
import com.devpbara.file.service.FileUrlSigner;
import com.devpbara.infrastructure.image.PagePreviewRenderer;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.dto.SpecRequests;
import com.devpbara.spec.dto.SpecResponses;
import com.devpbara.spec.mapper.SpecMapper;
import com.devpbara.spec.service.SpecService;
import io.modelcontextprotocol.common.McpTransportContext;
import io.modelcontextprotocol.spec.McpSchema.CallToolResult;
import io.modelcontextprotocol.spec.McpSchema.ImageContent;
import jakarta.validation.Validator;
import java.util.Base64;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.ai.mcp.server.enabled", havingValue = "true")
public class SpecWorkflowTools {

    private final DocumentService documents;
    private final DocumentSearchService search;
    private final SpecService specs;
    private final SpecMapper specMapper;
    private final PagePreviewRenderer previews;
    private final FileUrlSigner fileUrls;
    private final Validator validator;

    @McpTool(name = "get_document", description = "Get the title, page count and searchable page numbers for a DOC-n.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public DocumentInfo getDocument(@McpToolParam(description = "Document ID, for example DOC-1") String docId) {
        var document = documents.get(DocId.parse(docId));
        return new DocumentInfo(document.getId().toString(), document.getTitle(), search.coverage(document));
    }

    @McpTool(name = "search_document",
            description = "Find up to five page numbers and text snippets for a keyword or phrase in one document.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public SearchResult searchDocument(@McpToolParam(description = "Document ID, for example DOC-1") String docId,
                                       @McpToolParam(description = "Keyword or phrase in the document") String query) {
        return search.search(DocId.parse(docId), query);
    }

    @McpTool(name = "get_page_image", description = "Inspect a full page before choosing a SPEC rectangle.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public CallToolResult getPageImage(@McpToolParam(description = "Document ID, for example DOC-1") String docId,
                                      @McpToolParam(description = "One-based page number") int pageNumber) {
        var document = documents.get(DocId.parse(docId));
        document.ensureReady();
        var page = document.findPage(pageNumber)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAGE_NOT_FOUND, "페이지가 없습니다: " + pageNumber));
        String imageData = Base64.getEncoder().encodeToString(previews.renderJpeg(page.imageKey()));
        return CallToolResult.builder()
                .addTextContent("%s page %d. Original: %s"
                        .formatted(document.getId(), pageNumber, fileUrls.signedUrl(page.imageKey())))
                .addContent(new ImageContent(null, imageData, "image/jpeg", null))
                .build();
    }

    @McpTool(name = "list_specs", description = "List the existing SPEC pins on a page before creating a new one.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public List<SpecResponses.Item> listSpecs(@McpToolParam(description = "Document ID, for example DOC-1") String docId,
                                              @McpToolParam(description = "One-based page number") int pageNumber) {
        return specs.list(DocId.parse(docId), pageNumber).stream().map(specMapper::toItem).toList();
    }

    @McpTool(name = "get_spec", description = "Read one SPEC by ID, including its title, document, page and viewer URL.",
            annotations = @McpTool.McpAnnotations(readOnlyHint = true, openWorldHint = false))
    public SpecResponses.Detail getSpec(@McpToolParam(description = "SPEC ID, for example SPEC-12") String specId) {
        var detail = specs.getDetail(SpecId.parse(specId));
        return specMapper.toDetail(detail.spec(), detail.document());
    }

    @McpTool(name = "create_spec", description = "Create a SPEC on an inspected page and return its ID and viewer URL.",
            annotations = @McpTool.McpAnnotations(destructiveHint = false, openWorldHint = false))
    public SpecResponses.Detail createSpec(
            McpTransportContext context,
            @McpToolParam(description = "Document ID, for example DOC-1") String docId,
            @McpToolParam(description = "One-based page number") int pageNumber,
            @McpToolParam(description = "Short requirement name") String name,
            @McpToolParam(description = "Requirement and conditions shown in the document", required = false) String description,
            @McpToolParam(description = "Rectangle {x1,y1,x2,y2} in the range 0–1 relative to the full page, top-left origin")
            SpecRequests.Position position) {
        if (!(context.get(McpTransportConfig.USER_ID) instanceof Long userId)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        var request = new SpecRequests.Create(pageNumber, name, description, position);
        var violations = validator.validate(request);
        if (!violations.isEmpty()) {
            var violation = violations.iterator().next();
            throw BusinessException.invalidInput(violation.getPropertyPath() + ": " + violation.getMessage());
        }
        var rectangle = SpecPosition.of(position.x1(), position.y1(), position.x2(), position.y2());
        var created = specs.create(DocId.parse(docId), pageNumber, name, description, rectangle, userId);
        return specMapper.toDetail(created.spec(), created.document());
    }

    public record DocumentInfo(String docId, String title, Coverage coverage) { }
}
