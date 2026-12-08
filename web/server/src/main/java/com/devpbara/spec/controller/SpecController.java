package com.devpbara.spec.controller;

import com.devpbara.common.security.LoginUser;
import com.devpbara.document.domain.DocId;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.dto.SpecRequests;
import com.devpbara.spec.dto.SpecResponses;
import com.devpbara.spec.mapper.SpecMapper;
import com.devpbara.spec.service.SpecService;
import com.devpbara.spec.service.SpecService.SpecWithDocument;
import jakarta.validation.Valid;
import java.util.List;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 핀 API (T1-04). 경로의 ID는 {@code DOC-12}, {@code SPEC-104} 형식. */
@RestController
@RequiredArgsConstructor
public class SpecController {

    private final SpecService specService;
    private final SpecMapper specMapper;

    @PostMapping("/api/documents/{docId}/specs")
    @ResponseStatus(HttpStatus.CREATED)
    public SpecResponses.Detail create(@PathVariable String docId,
                                       @Valid @RequestBody SpecRequests.Create request,
                                       @AuthenticationPrincipal Jwt jwt) {
        SpecWithDocument created = specService.create(DocId.parse(docId), request.pageNumber(), request.name(),
                request.description(), toPosition(request.position()), LoginUser.from(jwt).id());
        return specMapper.toDetail(created.spec(), created.document());
    }

    @GetMapping("/api/documents/{docId}/specs")
    public List<SpecResponses.Item> list(@PathVariable String docId,
                                         @RequestParam(name = "page", required = false) Integer page) {
        return specService.list(DocId.parse(docId), page).stream().map(specMapper::toItem).toList();
    }

    @GetMapping("/api/specs/search")
    public List<SpecResponses.SearchItem> search(@RequestParam(name = "query", defaultValue = "") String query) {
        return specService.search(query).stream()
                .map(hit -> new SpecResponses.SearchItem(hit.specId().toString(), hit.name(), hit.documentTitle()))
                .toList();
    }

    /** Step 2/3 공용 계약 (C-04). */
    @GetMapping("/api/specs/{specId}")
    public SpecResponses.Detail get(@PathVariable String specId) {
        SpecWithDocument found = specService.getDetail(SpecId.parse(specId));
        return specMapper.toDetail(found.spec(), found.document());
    }

    @PatchMapping("/api/specs/{specId}")
    public SpecResponses.Detail update(@PathVariable String specId, @Valid @RequestBody SpecRequests.Update request) {
        SpecId id = SpecId.parse(specId);
        SpecPosition position = request.position() == null ? null : toPosition(request.position());
        specService.update(id, new SpecService.SpecChanges(request.name(), request.description(), position));
        SpecWithDocument found = specService.getDetail(id);
        return specMapper.toDetail(found.spec(), found.document());
    }

    @DeleteMapping("/api/specs/{specId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String specId) {
        specService.delete(SpecId.parse(specId));
    }

    private static SpecPosition toPosition(SpecRequests.Position p) {
        return SpecPosition.of(p.x1(), p.y1(), p.x2(), p.y2());
    }
}
