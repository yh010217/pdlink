package com.devpbara.spec.domain;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.document.domain.DocId;
import java.time.LocalDateTime;
import java.util.Objects;

/**
 * 핀(포스트잇). 문서의 특정 페이지 영역에 붙는 기획 항목. Document와 별도 Aggregate.
 *
 * <ul>
 *   <li>문서·페이지는 바꿀 수 없다. 영역/이름/설명만 수정 가능.</li>
 *   <li>삭제는 soft delete (C-11). 삭제된 핀은 수정할 수 없고, ID는 재사용하지 않는다.</li>
 * </ul>
 */
public class Spec {

    public static final int NAME_MAX_LENGTH = 100;
    public static final int DESCRIPTION_MAX_LENGTH = 2000;

    private final SpecId id;
    private final DocId docId;
    private final int pageNumber;
    private String name;
    private String description;
    private SpecPosition position;
    private final Long createdBy;
    private final LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;

    private Spec(SpecId id, DocId docId, int pageNumber, String name, String description,
                 SpecPosition position, Long createdBy,
                 LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt) {
        if (pageNumber < 1) {
            throw BusinessException.invalidInput("페이지 번호는 1 이상이어야 합니다: " + pageNumber);
        }
        this.id = Objects.requireNonNull(id, "id");
        this.docId = Objects.requireNonNull(docId, "docId");
        this.pageNumber = pageNumber;
        this.name = validateName(name);
        this.description = normalizeDescription(description);
        this.position = requirePosition(position);
        this.createdBy = createdBy;
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt");
        this.deletedAt = deletedAt;
    }

    /** 새 핀. 페이지 존재 여부는 호출하는 쪽(Service)에서 확인한다. */
    public static Spec create(SpecId id, DocId docId, int pageNumber, String name, String description,
                              SpecPosition position, Long createdBy, LocalDateTime now) {
        return new Spec(id, docId, pageNumber, name, description, position, createdBy, now, now, null);
    }

    /** 저장된 상태로 복원한다 (Repository/Mapper 전용). */
    public static Spec restore(SpecId id, DocId docId, int pageNumber, String name, String description,
                               SpecPosition position, Long createdBy,
                               LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt) {
        return new Spec(id, docId, pageNumber, name, description, position, createdBy,
                createdAt, updatedAt, deletedAt);
    }

    public void rename(String name, LocalDateTime now) {
        ensureNotDeleted();
        this.name = validateName(name);
        this.updatedAt = now;
    }

    public void changeDescription(String description, LocalDateTime now) {
        ensureNotDeleted();
        this.description = normalizeDescription(description);
        this.updatedAt = now;
    }

    public void moveTo(SpecPosition position, LocalDateTime now) {
        ensureNotDeleted();
        this.position = requirePosition(position);
        this.updatedAt = now;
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

    private void ensureNotDeleted() {
        if (isDeleted()) {
            throw new BusinessException(ErrorCode.SPEC_DELETED, "삭제된 스펙입니다: " + id);
        }
    }

    private static String validateName(String name) {
        String trimmed = name == null ? "" : name.strip();
        if (trimmed.isEmpty()) {
            throw BusinessException.invalidInput("스펙 이름이 비어 있습니다.");
        }
        if (trimmed.length() > NAME_MAX_LENGTH) {
            throw BusinessException.invalidInput("스펙 이름은 " + NAME_MAX_LENGTH + "자 이하여야 합니다.");
        }
        return trimmed;
    }

    /** 비어 있으면 null. 줄바꿈 등 서식은 그대로 둔다. */
    private static String normalizeDescription(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }
        if (description.length() > DESCRIPTION_MAX_LENGTH) {
            throw BusinessException.invalidInput("스펙 설명은 " + DESCRIPTION_MAX_LENGTH + "자 이하여야 합니다.");
        }
        return description;
    }

    private static SpecPosition requirePosition(SpecPosition position) {
        if (position == null) {
            throw BusinessException.invalidInput("스펙 영역이 없습니다.");
        }
        return position;
    }

    public SpecId getId() {
        return id;
    }

    public DocId getDocId() {
        return docId;
    }

    public int getPageNumber() {
        return pageNumber;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public SpecPosition getPosition() {
        return position;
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
}
