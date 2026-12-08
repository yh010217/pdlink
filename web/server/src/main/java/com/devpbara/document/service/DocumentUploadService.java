package com.devpbara.document.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.domain.Page;
import com.devpbara.document.repository.DocumentRepository;
import com.devpbara.document.repository.DocumentUploadRepository;
import com.devpbara.document.repository.DocumentUploadRepository.Claim;
import com.devpbara.document.repository.DocumentUploadRepository.Sources;
import com.devpbara.document.repository.PageSearchText;
import com.devpbara.infrastructure.storage.FileStorage;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class DocumentUploadService {

    private static final Logger log = LoggerFactory.getLogger(DocumentUploadService.class);

    private final DocumentRepository documents;
    private final DocumentUploadRepository uploads;
    private final DocumentService documentService;
    private final PageImageConverter converter;
    private final FileStorage storage;
    private final TransactionTemplate transactions;
    private final Clock clock;

    public DocId submit(String title, long userId, List<Resource> files) {
        if (files.isEmpty()) {
            throw BusinessException.invalidInput("업로드할 파일이 없습니다.");
        }
        DocId id = documents.nextId();
        Document document = Document.create(id, title, userId, LocalDateTime.now(clock));
        List<String> names = new ArrayList<>();
        List<String> savedKeys = new ArrayList<>();
        try {
            for (Resource file : files) {
                String name = Objects.requireNonNullElse(file.getFilename(), "file");
                try (var input = file.getInputStream()) {
                    converter.validateUpload(name, input);
                }
                String key = sourceKey(id, names.size());
                savedKeys.add(key);
                try (var input = file.getInputStream()) {
                    storage.save(key, input);
                }
                names.add(name);
            }
        } catch (IOException e) {
            savedKeys.forEach(documentService::deleteQuietly);
            throw new UncheckedIOException(e);
        } catch (RuntimeException e) {
            savedKeys.forEach(documentService::deleteQuietly);
            throw e;
        }
        try {
            transactions.executeWithoutResult(status -> {
                documents.save(document);
                uploads.enqueue(id, names);
            });
            return id;
        } catch (RuntimeException e) {
            // 커밋 중 연결이 끊겼다면 실제로 접수된 문서의 원본은 지우지 않는다.
            try {
                if (documents.findById(id).isEmpty()) {
                    savedKeys.forEach(documentService::deleteQuietly);
                }
            } catch (RuntimeException lookupError) {
                e.addSuppressed(lookupError);
            }
            throw e;
        }
    }

    void processNext() {
        uploads.claimNext().ifPresent(this::process);
    }

    private void process(Claim claim) {
        Sources sources = claim.sources();
        List<String> savedKeys = new ArrayList<>();
        List<PageSearchText> searchTexts = new ArrayList<>();
        try {
            Document document = documentService.get(sources.id());
            LocalDateTime now = LocalDateTime.now(clock);
            for (int i = 0; i < sources.fileNames().size(); i++) {
                try (var input = storage.load(sourceKey(sources.id(), i))) {
                    var file = new UploadedFile(sources.fileNames().get(i), input.readAllBytes());
                    converter.convert(file, image ->
                            documentService.storePage(document, image, now, savedKeys, searchTexts));
                }
            }
            transactions.executeWithoutResult(status -> {
                // 같은 문서의 작업을 다른 워커가 인수했거나 문서가 삭제됐으면 이 결과를 공개하지 않는다.
                if (!uploads.markReady(claim)) {
                    throw new BusinessException(ErrorCode.CONFLICT, "문서 처리 작업이 종료되었습니다.");
                }
                documents.saveWithPages(document, 0, searchTexts);
            });
        } catch (IOException | RuntimeException e) {
            uploads.markFailed(claim, failureMessage(sources.id(), e));
            // 완료 커밋의 응답을 받지 못했더라도 DB가 이미 참조하는 이미지는 유지한다.
            var publishedKeys = documents.findById(sources.id()).stream()
                    .flatMap(document -> document.getPages().stream())
                    .map(Page::imageKey)
                    .collect(Collectors.toSet());
            savedKeys.stream().filter(key -> !publishedKeys.contains(key)).forEach(documentService::deleteQuietly);
        }
    }

    void cleanUpSources() {
        for (Sources sources : uploads.findSourcesToCleanUp()) {
            try {
                for (int i = 0; i < sources.fileNames().size(); i++) {
                    storage.delete(sourceKey(sources.id(), i));
                }
                uploads.markSourcesCleaned(sources.id());
            } catch (RuntimeException e) {
                log.warn("업로드 원본 정리 실패: {}", sources.id(), e);
                uploads.postponeCleanup(sources.id());
            }
        }
    }

    private static String failureMessage(DocId id, Exception error) {
        if (error instanceof BusinessException business) {
            return business.getMessage();
        }
        log.error("문서 처리 실패: {}", id, error);
        return "서버에서 페이지를 준비하지 못했습니다.";
    }

    private static String sourceKey(DocId id, int index) {
        return "document-uploads/" + id + "/" + index;
    }
}
