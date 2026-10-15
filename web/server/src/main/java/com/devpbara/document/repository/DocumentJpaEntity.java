package com.devpbara.document.repository;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "documents")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DocumentJpaEntity {

    /** DOC-{id}. document_seq에서 미리 발급받은 값을 넣는다. */
    @Id
    private Long id;

    private String title;
    private Long projectId;
    private Long createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;

    /** 낙관적 락. null이면 신규 엔티티로 판단된다 (Spring Data isNew). */
    @Version
    private Long version;

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL)
    @OrderBy("pageNumber ASC")
    private List<PageJpaEntity> pages = new ArrayList<>();

    public DocumentJpaEntity(Long id, String title, Long projectId, Long createdBy,
                             LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt) {
        this.id = id;
        this.title = title;
        this.projectId = projectId;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.deletedAt = deletedAt;
    }

    public void update(String title, Long projectId, LocalDateTime updatedAt, LocalDateTime deletedAt) {
        this.title = title;
        this.projectId = projectId;
        this.updatedAt = updatedAt;
        this.deletedAt = deletedAt;
    }

    public void addPage(PageJpaEntity page) {
        page.setDocument(this);
        pages.add(page);
    }
}
