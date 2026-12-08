package com.devpbara.spec.repository;

import com.devpbara.document.domain.DocId;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecId;
import java.util.List;
import java.util.Optional;

public interface SpecRepository {

    record SearchHit(SpecId specId, String name, String documentTitle) {
    }

    /** 새 스펙 ID 발급. 한 번 발급된 번호는 저장되지 않아도 재사용하지 않는다. */
    SpecId nextId();

    /** 삭제된 스펙도 포함해서 찾는다 (C-11: 삭제된 스펙도 정보 응답). */
    Optional<Spec> findById(SpecId id);

    /** 문서의 삭제되지 않은 스펙, ID 순. */
    List<Spec> findActiveByDocument(DocId docId);

    /** 문서 특정 페이지의 삭제되지 않은 스펙, ID 순. */
    List<Spec> findActiveByPage(DocId docId, int pageNumber);

    List<SearchHit> searchActive(String query, int limit);

    /** 신규면 생성, 기존이면 변경 사항을 반영한다. */
    Spec save(Spec spec);
}
