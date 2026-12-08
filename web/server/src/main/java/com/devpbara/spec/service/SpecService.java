package com.devpbara.spec.service;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import com.devpbara.document.repository.DocumentRepository;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecId;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.repository.SpecRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 핀 유스케이스 (T1-04). 문서 조회는 DocumentRepository를 직접 사용 (spec → document 단방향). */
@Service
@RequiredArgsConstructor
public class SpecService {

    private final SpecRepository specRepository;
    private final DocumentRepository documentRepository;
    private final Clock clock;

    /** 수정용 변경 내용. null 필드는 바꾸지 않는다. */
    public record SpecChanges(String name, String description, SpecPosition position) {
    }

    /** 핀과 그 문서 (계약 응답 조립용). */
    public record SpecWithDocument(Spec spec, Document document) {
    }

    @Transactional
    public SpecWithDocument create(DocId docId, int pageNumber, String name, String description,
                                   SpecPosition position, Long userId) {
        Document document = findActiveDocument(docId);
        if (document.findPage(pageNumber).isEmpty()) {
            throw new BusinessException(ErrorCode.PAGE_NOT_FOUND, docId + "에 " + pageNumber + "페이지가 없습니다.");
        }
        Spec spec = Spec.create(specRepository.nextId(), docId, pageNumber, name, description, position,
                userId, LocalDateTime.now(clock));
        return new SpecWithDocument(specRepository.save(spec), document);
    }

    /** 삭제되지 않은 핀 목록. pageNumber가 null이면 문서 전체. */
    @Transactional(readOnly = true)
    public List<Spec> list(DocId docId, Integer pageNumber) {
        findActiveDocument(docId);
        return pageNumber == null
                ? specRepository.findActiveByDocument(docId)
                : specRepository.findActiveByPage(docId, pageNumber);
    }

    @Transactional(readOnly = true)
    public List<SpecRepository.SearchHit> search(String query) {
        String term = query.strip();
        if (term.length() > 100) {
            throw BusinessException.invalidInput("SPEC 검색어는 100자까지 입력할 수 있습니다.");
        }
        return specRepository.searchActive(term, 12);
    }

    /** 삭제된 핀·문서도 조회한다 (C-11: 코드 주석이 참조할 수 있음). */
    @Transactional(readOnly = true)
    public SpecWithDocument getDetail(SpecId specId) {
        Spec spec = findSpec(specId);
        Document document = documentRepository.findById(spec.getDocId())
                .orElseThrow(() -> new IllegalStateException(specId + "의 문서가 없습니다: " + spec.getDocId()));
        return new SpecWithDocument(spec, document);
    }

    @Transactional
    public Spec update(SpecId specId, SpecChanges changes) {
        Spec spec = findSpec(specId);
        LocalDateTime now = LocalDateTime.now(clock);
        if (changes.name() != null) {
            spec.rename(changes.name(), now);
        }
        if (changes.description() != null) {
            spec.changeDescription(changes.description(), now);
        }
        if (changes.position() != null) {
            spec.moveTo(changes.position(), now);
        }
        return specRepository.save(spec);
    }

    /** soft delete (C-11). 이미 삭제됐으면 그대로 성공. */
    @Transactional
    public void delete(SpecId specId) {
        Spec spec = findSpec(specId);
        spec.delete(LocalDateTime.now(clock));
        specRepository.save(spec);
    }

    private Spec findSpec(SpecId specId) {
        return specRepository.findById(specId)
                .orElseThrow(() -> new BusinessException(ErrorCode.SPEC_NOT_FOUND, "스펙이 없습니다: " + specId));
    }

    private Document findActiveDocument(DocId docId) {
        return documentRepository.findById(docId)
                .filter(document -> !document.isDeleted())
                .orElseThrow(() -> new BusinessException(ErrorCode.DOCUMENT_NOT_FOUND, "문서가 없습니다: " + docId));
    }
}
