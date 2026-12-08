package com.devpbara.document.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * 기획 문서. {@link Page}를 포함하는 Aggregate Root.
 *
 * <ul>
 *   <li>페이지는 맨 뒤에 추가만 가능하다 (C-10). 번호는 1부터 연속.</li>
 *   <li>삭제는 soft delete. 삭제된 문서는 수정할 수 없다.</li>
 * </ul>
 */
public class Document {

    public static final int TITLE_MAX_LENGTH = 200;

    private final DocId id;
    private String title;
    private final Long projectId;
    private final Long createdBy;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
    private final List<Page> pages;
    private final DocumentProcessingStatus processingStatus;
    private final String processingError;

    private Document(DocId id, String title, Long projectId, Long createdBy,
                     LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt,
                     List<Page> pages, DocumentProcessingStatus processingStatus, String processingError) {
        this.id = Objects.requireNonNull(id, "id");
        this.title = validateTitle(title);
        this.projectId = projectId;
        this.createdBy = createdBy;
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
        this.deletedAt = deletedAt;
        this.pages = new ArrayList<>(pages);
        this.processingStatus = processingStatus;
        this.processingError = processingError;
    }

    /** 새 문서. 페이지는 {@link #addPage}로 추가한다. */
    public static Document create(DocId id, String title, Long createdBy, LocalDateTime now) {
        return new Document(id, title, null, createdBy, now, now, null, List.of(),
                DocumentProcessingStatus.READY, null);
    }

    /** 저장된 상태로 복원한다 (Repository/Mapper 전용). pages는 페이지 번호 순이어야 한다. */
    public static Document restore(DocId id, String title, Long projectId, Long createdBy,
                                   LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt,
                                   List<Page> pages, DocumentProcessingStatus processingStatus, String processingError) {
        for (int i = 0; i < pages.size(); i++) {
            if (pages.get(i).pageNumber() != i + 1) {
                throw new IllegalStateException(id + "의 페이지 번호가 연속되지 않습니다.");
            }
        }
        return new Document(id, title, projectId, createdBy, createdAt, updatedAt, deletedAt, pages,
                processingStatus, processingError);
    }

    public void ensureReady() {
        if (processingStatus == DocumentProcessingStatus.FAILED) {
            throw new BusinessException(ErrorCode.CONFLICT, "페이지 준비에 실패한 문서입니다: " + id);
        }
        if (processingStatus != DocumentProcessingStatus.READY) {
            throw new BusinessException(ErrorCode.CONFLICT, "아직 페이지를 준비하고 있습니다: " + id);
        }
    }

    public void rename(String title, LocalDateTime now) {
        ensureNotDeleted();
        this.title = validateTitle(title);
        this.updatedAt = now;
    }

    /** 맨 뒤에 페이지를 추가하고, 추가된 페이지를 반환한다. */
    public Page addPage(String imageKey, int width, int height, LocalDateTime now) {
        ensureNotDeleted();
        Page page = new Page(pages.size() + 1, imageKey, width, height, now);
        pages.add(page);
        this.updatedAt = now;
        return page;
    }

    /** soft delete. 이미 삭제됐으면 아무 일도 하지 않는다. */
    public void delete(LocalDateTime now) {
        if (isDeleted()) {
            return;
        }
        this.deletedAt = now;
        this.updatedAt = now;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public int totalPages() {
        return pages.size();
    }

    public Optional<Page> findPage(int pageNumber) {
        if (pageNumber < 1 || pageNumber > pages.size()) {
            return Optional.empty();
        }
        return Optional.of(pages.get(pageNumber - 1));
    }

    private void ensureNotDeleted() {
        if (isDeleted()) {
            throw new BusinessException(ErrorCode.DOCUMENT_DELETED, "삭제된 문서입니다: " + id);
        }
    }

    private static String validateTitle(String title) {
        String trimmed = title == null ? "" : title.strip();
        if (trimmed.isEmpty()) {
            throw BusinessException.invalidInput("문서 제목이 비어 있습니다.");
        }
        if (trimmed.length() > TITLE_MAX_LENGTH) {
            throw BusinessException.invalidInput("문서 제목은 " + TITLE_MAX_LENGTH + "자 이하여야 합니다.");
        }
        return trimmed;
    }

    public DocId getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public Long getProjectId() {
        return projectId;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public LocalDateTime getDeletedAt() {
        return deletedAt;
    }

    public List<Page> getPages() {
        return Collections.unmodifiableList(pages);
    }

    public DocumentProcessingStatus getProcessingStatus() {
        return processingStatus;
    }

    public String getProcessingError() {
        return processingError;
    }
}
