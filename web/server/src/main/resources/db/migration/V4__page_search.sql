-- 검색 데이터는 렌더링한 페이지에서 파생되며 기존 이미지 조회와 분리한다.
CREATE TABLE page_search
(
    document_id BIGINT     NOT NULL,
    page_number INT        NOT NULL,
    search_text MEDIUMTEXT NOT NULL,
    PRIMARY KEY (document_id, page_number),
    CONSTRAINT fk_page_search_page FOREIGN KEY (document_id, page_number)
        REFERENCES pages (document_id, page_number)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
