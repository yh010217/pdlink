package com.devpbara.infrastructure.storage;

import java.io.InputStream;

/**
 * 업로드 파일 저장소. 구현 기술(로컬 디스크, 오브젝트 스토리지 등)을 Service에서 숨긴다.
 *
 * <p>key는 '/' 구분의 상대 경로 형태 (예: {@code documents/DOC-1/page-1.webp}).
 * 어떤 key를 쓸지는 호출하는 쪽(Service)이 정한다.
 */
public interface FileStorage {

    /** 같은 key가 있으면 덮어쓴다. */
    void save(String key, InputStream content);

    /** 호출한 쪽에서 스트림을 닫아야 한다. 없으면 {@link FileStorageException}. */
    InputStream load(String key);

    boolean exists(String key);

    /** 없으면 아무 일도 하지 않는다. */
    void delete(String key);
}
