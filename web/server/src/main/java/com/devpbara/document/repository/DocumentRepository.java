package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.document.domain.Document;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository {

    /** 새 문서 ID 발급. 한 번 발급된 번호는 저장되지 않아도 재사용하지 않는다. */
    DocId nextId();

    /** 삭제된 문서도 포함해서 찾는다 (삭제 여부 판단은 호출하는 쪽에서). */
    Optional<Document> findById(DocId id);

    boolean isEmpty();

    /** 삭제되지 않은 문서 목록 (최근 수정 순), 핀 개수 포함. */
    List<DocumentSummary> findActiveSummaries();

    /** 신규면 생성, 기존이면 변경 사항(제목, 삭제, 추가된 페이지)을 반영한다. */
    Document save(Document document);

    Document saveWithPages(Document document, int previousPageCount, List<PageSearchText> searchTexts);

    List<Integer> findSearchablePages(DocId id);

    List<PageSearchText> findPageSearchTexts(DocId id);
}
