package com.devpbara.spec.repository;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 문서·페이지는 연관관계 없이 ID 값으로만 참조한다 (별도 Aggregate). */
@Entity
@Table(name = "specs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SpecJpaEntity {

    /** SPEC-{id}. spec_seq에서 미리 발급받은 값을 넣는다. */
    @Id
    private Long id;

    private Long documentId;
    private int pageNumber;
    private String name;
    private String description;
    private double x1;
    private double y1;
    private double x2;
    private double y2;
    private Long createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;

    /** 낙관적 락. null이면 신규 엔티티로 판단된다 (Spring Data isNew). */
    @Version
    private Long version;

    public SpecJpaEntity(Long id, Long documentId, int pageNumber, String name, String description,
                         double x1, double y1, double x2, double y2, Long createdBy,
                         LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime deletedAt) {
        this.id = id;
        this.documentId = documentId;
        this.pageNumber = pageNumber;
        this.name = name;
        this.description = description;
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.deletedAt = deletedAt;
    }

    public void update(String name, String description, double x1, double y1, double x2, double y2,
                       LocalDateTime updatedAt, LocalDateTime deletedAt) {
        this.name = name;
        this.description = description;
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.updatedAt = updatedAt;
        this.deletedAt = deletedAt;
    }
}
