package com.devpbara.document.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.repository.DocumentRepository;
import com.devpbara.document.repository.DocumentSummary;
import com.devpbara.document.repository.PageSearchText;
import com.devpbara.infrastructure.image.PageImage;
import com.devpbara.infrastructure.storage.FileStorage;
import java.io.ByteArrayInputStream;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 문서 유스케이스 (T1-03).
 *
 * <p>업로드는 이미지 변환(PDF 렌더링)이 오래 걸릴 수 있어 메서드 전체를 트랜잭션으로 묶지 않는다.
 * 변환 → 파일 저장 → DB 저장(Repository.save 트랜잭션) 순서로 하고, DB 저장이 실패하면 저장한 파일을 지운다.
 */
@Service
@RequiredArgsConstructor
public class DocumentService {

    private static final Logger log = LoggerFactory.getLogger(DocumentService.class);

    private final DocumentRepository documentRepository;
    private final PageImageConverter pageImageConverter;
    private final FileStorage fileStorage;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<DocumentSummary> list() {
        return documentRepository.findActiveSummaries();
    }

    /** 삭제된 문서는 없는 것으로 본다. */
    @Transactional(readOnly = true)
    public Document get(DocId docId) {
        return findActive(docId);
    }

    public Document create(String title, List<UploadedFile> files, Long userId, boolean requireSearchable) {
        List<PageImage> images = pageImageConverter.convert(files);
        if (requireSearchable && images.stream().noneMatch(image -> image.searchText() != null)) {
            throw new BusinessException(ErrorCode.OCR_REQUIRED, "검색할 텍스트가 없습니다. 검색 가능한 PDF를 올려 주세요.");
        }
        LocalDateTime now = LocalDateTime.now(clock);
        Document document = Document.create(documentRepository.nextId(), title, userId, now);
        return saveWithPages(document, images, now);
    }

    /** 맨 뒤에 페이지 추가 (C-10). */
    public Document addPages(DocId docId, List<UploadedFile> files) {
        Document document = findActive(docId);
        document.ensureReady();
        List<PageImage> images = pageImageConverter.convert(files);
        return saveWithPages(document, images, LocalDateTime.now(clock));
    }

    @Transactional
    public Document rename(DocId docId, String title) {
        Document document = findActive(docId);
        document.rename(title, LocalDateTime.now(clock));
        return documentRepository.save(document);
    }

    /** soft delete. 파일과 핀은 남긴다 (코드 주석이 핀을 참조할 수 있음, C-11). */
    @Transactional
    public void delete(DocId docId) {
        Document document = findActive(docId);
        document.delete(LocalDateTime.now(clock));
        documentRepository.save(document);
    }

    private Document saveWithPages(Document document, List<PageImage> images, LocalDateTime now) {
        int previousPageCount = document.totalPages();
        List<String> savedKeys = new ArrayList<>();
        List<PageSearchText> searchTexts = new ArrayList<>();
        try {
            for (PageImage image : images) {
                storePage(document, image, now, savedKeys, searchTexts);
            }
            return documentRepository.saveWithPages(document, previousPageCount, searchTexts);
        } catch (RuntimeException e) {
            savedKeys.forEach(this::deleteQuietly);
            throw e;
        }
    }

    void storePage(Document document, PageImage image, LocalDateTime now,
                   List<String> savedKeys, List<PageSearchText> searchTexts) {
        String key = newImageKey(document.getId(), image.extension());
        savedKeys.add(key);
        fileStorage.save(key, new ByteArrayInputStream(image.content()));
        var page = document.addPage(key, image.width(), image.height(), now);
        if (image.searchText() != null) {
            searchTexts.add(new PageSearchText(page.pageNumber(), image.searchText()));
        }
    }

    /** 페이지 번호 대신 UUID를 쓴다 — 동시에 페이지를 추가해도 파일이 덮어써지지 않게. */
    private static String newImageKey(DocId docId, String extension) {
        return "documents/" + docId + "/" + UUID.randomUUID() + "." + extension;
    }

    void deleteQuietly(String key) {
        try {
            fileStorage.delete(key);
        } catch (RuntimeException e) {
            log.warn("업로드 실패 후 파일 정리 실패: {}", key, e);
        }
    }

    private Document findActive(DocId docId) {
        return documentRepository.findById(docId)
                .filter(document -> !document.isDeleted())
                .orElseThrow(() -> new BusinessException(ErrorCode.DOCUMENT_NOT_FOUND, "문서가 없습니다: " + docId));
    }
}
