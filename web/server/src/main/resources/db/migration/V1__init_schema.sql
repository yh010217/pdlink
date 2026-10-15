-- T1-02 초기 스키마 (MariaDB 10.6+ 권장: SEQUENCE 10.3+, CHECK 10.2+)
-- 이미 적용된 V 파일은 수정하지 않는다. 변경은 새 V 파일로 추가한다.

-- 공개 번호 발급용 시퀀스. DOC-{n}, SPEC-{n}의 n이 곧 PK (재사용 금지: C-03, C-11)
CREATE SEQUENCE document_seq START WITH 1 INCREMENT BY 1 NOCACHE;
CREATE SEQUENCE spec_seq START WITH 1 INCREMENT BY 1 NOCACHE;

CREATE TABLE users
(
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    login_id      VARCHAR(100) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    display_name  VARCHAR(50)  NOT NULL,
    role          VARCHAR(20)  NOT NULL COMMENT 'ADMIN | MEMBER',
    created_at    DATETIME(6)  NOT NULL,
    updated_at    DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_login_id UNIQUE (login_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE documents
(
    id         BIGINT       NOT NULL COMMENT 'DOC-{id}. document_seq로 발급',
    title      VARCHAR(200) NOT NULL,
    project_id BIGINT       NULL COMMENT 'C-12: Step 3 대비 자리만 확보',
    created_by BIGINT       NULL,
    created_at DATETIME(6)  NOT NULL,
    updated_at DATETIME(6)  NOT NULL,
    deleted_at DATETIME(6)  NULL COMMENT 'soft delete',
    version    BIGINT       NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT fk_documents_created_by FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- 페이지는 추가만 가능 (C-10). page_number는 문서 안에서 1부터 연속
CREATE TABLE pages
(
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    document_id BIGINT       NOT NULL,
    page_number INT          NOT NULL,
    image_key   VARCHAR(255) NOT NULL COMMENT 'FileStorage key. URL은 응답 시 PUBLIC_BASE_URL로 조립',
    width       INT          NOT NULL,
    height      INT          NOT NULL,
    created_at  DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_pages_document_page UNIQUE (document_id, page_number),
    CONSTRAINT fk_pages_document FOREIGN KEY (document_id) REFERENCES documents (id),
    CONSTRAINT ck_pages_page_number CHECK (page_number >= 1),
    CONSTRAINT ck_pages_size CHECK (width > 0 AND height > 0)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- 핀. 좌표는 0~1 정규화 비율, 좌상단(x1,y1) / 우하단(x2,y2) (C-01)
CREATE TABLE specs
(
    id          BIGINT        NOT NULL COMMENT 'SPEC-{id}. spec_seq로 발급',
    document_id BIGINT        NOT NULL,
    page_number INT           NOT NULL,
    name        VARCHAR(100)  NOT NULL,
    description VARCHAR(2000) NULL,
    x1          DOUBLE        NOT NULL,
    y1          DOUBLE        NOT NULL,
    x2          DOUBLE        NOT NULL,
    y2          DOUBLE        NOT NULL,
    created_by  BIGINT        NULL,
    created_at  DATETIME(6)   NOT NULL,
    updated_at  DATETIME(6)   NOT NULL,
    deleted_at  DATETIME(6)   NULL COMMENT 'soft delete (C-11)',
    version     BIGINT        NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    INDEX idx_specs_document_page (document_id, page_number),
    CONSTRAINT fk_specs_page FOREIGN KEY (document_id, page_number) REFERENCES pages (document_id, page_number),
    CONSTRAINT fk_specs_created_by FOREIGN KEY (created_by) REFERENCES users (id),
    CONSTRAINT ck_specs_position CHECK (
        x1 >= 0 AND y1 >= 0 AND x2 <= 1 AND y2 <= 1 AND x1 < x2 AND y1 < y2
        )
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
