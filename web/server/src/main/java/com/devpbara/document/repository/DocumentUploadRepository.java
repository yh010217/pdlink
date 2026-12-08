package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import java.util.List;
import java.util.Optional;

public interface DocumentUploadRepository {

    void enqueue(DocId id, List<String> fileNames);

    Optional<Claim> claimNext();

    /** 같은 트랜잭션에서 페이지와 검색 텍스트를 저장할 때만 호출한다. */
    boolean markReady(Claim claim);

    void markFailed(Claim claim, String message);

    List<Sources> findSourcesToCleanUp();

    void markSourcesCleaned(DocId id);

    void postponeCleanup(DocId id);

    record Sources(DocId id, List<String> fileNames) {
    }

    record Claim(Sources sources, String token) {
    }
}
