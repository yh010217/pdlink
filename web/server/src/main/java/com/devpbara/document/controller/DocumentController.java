package com.devpbara.document.controller;

import com.devpbara.common.security.LoginUser;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.DocumentProcessingStatus;
import com.devpbara.document.dto.DocumentResponses;
import com.devpbara.document.dto.RenameDocumentRequest;
import com.devpbara.document.mapper.DocumentMapper;
import com.devpbara.document.service.DocumentService;
import com.devpbara.document.service.DocumentUploadService;
import com.devpbara.document.service.UploadedFile;
import jakarta.validation.Valid;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 문서 API (T1-03). 경로의 docId는 {@code DOC-12} 형식. */
@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;
    private final DocumentUploadService documentUploadService;
    private final DocumentMapper documentMapper;

    @GetMapping
    public List<DocumentResponses.Summary> list() {
        return documentService.list().stream().map(documentMapper::toSummary).toList();
    }

    /** multipart: {@code title} + {@code files}(이미지 N장 / PDF, 순서 = 페이지 순서). */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentResponses.Detail create(@RequestParam String title,
                                           @RequestParam("files") List<MultipartFile> files,
                                           @RequestParam(defaultValue = "false") boolean requireSearchable,
                                           @AuthenticationPrincipal Jwt jwt) {
        return documentMapper.toDetail(documentService.create(title, toUploadedFiles(files), LoginUser.from(jwt).id(),
                requireSearchable));
    }

    /** 웹의 새 문서는 원본 저장 후 먼저 접수하고, 페이지 준비 상태는 문서 상세에서 확인한다. */
    @PostMapping(path = "/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentResponses.UploadReceipt> upload(@RequestParam String title,
                                                                  @RequestParam("files") List<MultipartFile> files,
                                                                  @AuthenticationPrincipal Jwt jwt) {
        DocId docId = documentUploadService.submit(title, LoginUser.from(jwt).id(), files.stream()
                .filter(file -> !file.isEmpty())
                .map(MultipartFile::getResource)
                .toList());
        return ResponseEntity.accepted().location(URI.create("/api/documents/" + docId))
                .body(new DocumentResponses.UploadReceipt(docId.toString(), DocumentProcessingStatus.PENDING));
    }

    @GetMapping("/{docId}")
    public DocumentResponses.Detail get(@PathVariable String docId) {
        return documentMapper.toDetail(documentService.get(DocId.parse(docId)));
    }

    /** 맨 뒤에 페이지 추가 (붙여넣기 이미지 등). multipart: {@code files}. */
    @PostMapping(path = "/{docId}/pages", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DocumentResponses.Detail addPages(@PathVariable String docId,
                                             @RequestParam("files") List<MultipartFile> files) {
        return documentMapper.toDetail(documentService.addPages(DocId.parse(docId), toUploadedFiles(files)));
    }

    @PatchMapping("/{docId}")
    public DocumentResponses.Detail rename(@PathVariable String docId, @Valid @RequestBody RenameDocumentRequest request) {
        return documentMapper.toDetail(documentService.rename(DocId.parse(docId), request.title()));
    }

    @DeleteMapping("/{docId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String docId) {
        documentService.delete(DocId.parse(docId));
    }

    private static List<UploadedFile> toUploadedFiles(List<MultipartFile> files) {
        return files.stream()
                .filter(file -> !file.isEmpty())
                .map(DocumentController::toUploadedFile)
                .toList();
    }

    private static UploadedFile toUploadedFile(MultipartFile file) {
        try {
            String name = file.getOriginalFilename() == null ? "file" : file.getOriginalFilename();
            return new UploadedFile(name, file.getBytes());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
