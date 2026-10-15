package com.devpbara.document.repository;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "pages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PageJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private DocumentJpaEntity document;

    private int pageNumber;
    private String imageKey;
    private int width;
    private int height;
    private LocalDateTime createdAt;

    public PageJpaEntity(int pageNumber, String imageKey, int width, int height, LocalDateTime createdAt) {
        this.pageNumber = pageNumber;
        this.imageKey = imageKey;
        this.width = width;
        this.height = height;
        this.createdAt = createdAt;
    }

    void setDocument(DocumentJpaEntity document) {
        this.document = document;
    }
}
