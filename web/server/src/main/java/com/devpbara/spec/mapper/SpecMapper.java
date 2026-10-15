package com.devpbara.spec.mapper;

import com.devpbara.document.domain.DocId;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.repository.SpecJpaEntity;
import org.springframework.stereotype.Component;

@Component
public class SpecMapper {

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
}
