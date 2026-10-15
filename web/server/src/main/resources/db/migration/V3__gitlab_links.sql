-- Step 3: GitLab 프로젝트와 코드 속 @spec 주석 위치 (C-25)

CREATE TABLE gitlab_projects
(
    id                  BIGINT        NOT NULL AUTO_INCREMENT,
    gitlab_project_id   BIGINT        NOT NULL COMMENT 'GitLab의 프로젝트 id',
    path_with_namespace VARCHAR(300)  NOT NULL,
    web_url             VARCHAR(500)  NOT NULL,
    branch              VARCHAR(200)  NOT NULL COMMENT '스캔 대상 브랜치',
    last_scanned_sha    VARCHAR(64)   NULL,
    last_scanned_at     DATETIME(6)   NULL,
    scan_status         VARCHAR(20)   NOT NULL COMMENT 'NEVER | RUNNING | SUCCEEDED | FAILED',
    scan_message        VARCHAR(1000) NULL,
    created_at          DATETIME(6)   NOT NULL,
    updated_at          DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_gitlab_projects_gitlab_id UNIQUE (gitlab_project_id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- spec_id는 FK 없음: 없는/삭제된 SPEC을 참조하는 주석도 기록해 "끊어진 참조"를 찾을 수 있게
CREATE TABLE spec_links
(
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    project_id  BIGINT        NOT NULL,
    spec_id     BIGINT        NOT NULL COMMENT 'SPEC-{n}의 n',
    file_path   VARCHAR(1000) NOT NULL,
    line_number INT           NOT NULL COMMENT '1-base',
    commit_sha  VARCHAR(64)   NOT NULL,
    line_text   VARCHAR(500)  NOT NULL,
    scanned_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    INDEX idx_spec_links_spec (spec_id),
    INDEX idx_spec_links_file (project_id, file_path(255)),
    CONSTRAINT fk_spec_links_project FOREIGN KEY (project_id) REFERENCES gitlab_projects (id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
