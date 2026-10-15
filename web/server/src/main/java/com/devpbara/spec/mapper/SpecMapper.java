package com.devpbara.spec.mapper;

import com.devpbara.common.config.AppProperties;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.file.service.FileUrlSigner;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.dto.SpecResponses;
import com.devpbara.spec.repository.SpecJpaEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SpecMapper {

    private final AppProperties appProperties;
    private final FileUrlSigner fileUrlSigner;

    // ---- Entity ↔ Domain ----

    public Spec toDomain(SpecJpaEntity entity) {
        return Spec.restore(
                SpecId.of(entity.getId()),
                DocId.of(entity.getDocumentId()),
                entity.getPageNumber(),
                entity.getName(),
                entity.getDescription(),
                new SpecPosition(entity.getX1(), entity.getY1(), entity.getX2(), entity.getY2()),
                entity.getCreatedBy(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getDeletedAt());
    }

    public SpecJpaEntity toNewEntity(Spec spec) {
        SpecPosition p = spec.getPosition();
        return new SpecJpaEntity(
                spec.getId().value(),
                spec.getDocId().value(),
                spec.getPageNumber(),
                spec.getName(),
                spec.getDescription(),
                p.x1(), p.y1(), p.x2(), p.y2(),
                spec.getCreatedBy(),
                spec.getCreatedAt(),
                spec.getUpdatedAt(),
                spec.getDeletedAt());
    }

    // ---- Domain → Response ----

    /** 계약 응답 조립. document는 삭제된 문서일 수 있다. */
    public SpecResponses.Detail toDetail(Spec spec, Document document) {
        String pageImageUrl = document.findPage(spec.getPageNumber())
                .map(page -> fileUrlSigner.signedUrl(page.imageKey()))
                .orElse(null);
        return new SpecResponses.Detail(
                spec.getId().toString(),
                spec.getName(),
                spec.getDescription(),
                new SpecResponses.DocumentRef(
                        document.getId().toString(),
                        document.getTitle(),
                        spec.getPageNumber(),
                        document.totalPages(),
                        pageImageUrl),
                toPosition(spec.getPosition()),
                viewerUrl(spec),
                spec.isDeleted() || document.isDeleted());
    }

    public SpecResponses.Item toItem(Spec spec) {
        return new SpecResponses.Item(
                spec.getId().toString(),
                spec.getPageNumber(),
                spec.getName(),
                spec.getDescription(),
                toPosition(spec.getPosition()),
                viewerUrl(spec),
                spec.getCreatedAt(),
                spec.getUpdatedAt());
    }

    /** 뷰어 URL: {@code {PUBLIC_BASE_URL}/docs/DOC-n?page=p&highlight=SPEC-m}. */
    private String viewerUrl(Spec spec) {
        return appProperties.publicBaseUrl() + "/docs/" + spec.getDocId()
                + "?page=" + spec.getPageNumber() + "&highlight=" + spec.getId();
    }

    private static SpecResponses.Position toPosition(SpecPosition p) {
        return new SpecResponses.Position(p.x1(), p.y1(), p.x2(), p.y2());
    }
}
