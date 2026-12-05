CREATE TABLE space_discussions (
    id             VARCHAR(36)  NOT NULL PRIMARY KEY,
    space_id       VARCHAR(42)  NOT NULL,
    block_id       VARCHAR(36)  NULL,
    anchor_excerpt VARCHAR(160) NULL,
    resolved_at    DATETIME(6)  NULL,
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_space_discussions_space (space_id, created_at, id),
    CONSTRAINT fk_space_discussions_space FOREIGN KEY (space_id) REFERENCES spaces (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE space_comments (
    id            VARCHAR(36)  NOT NULL PRIMARY KEY,
    seq           BIGINT       NOT NULL AUTO_INCREMENT UNIQUE,
    discussion_id VARCHAR(36)  NOT NULL,
    author_id     BIGINT       NULL,
    body          VARCHAR(4000) NOT NULL,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    edited_at     DATETIME(6)  NULL,
    deleted_at    DATETIME(6)  NULL,
    INDEX idx_space_comments_discussion (discussion_id, seq),
    CONSTRAINT fk_space_comments_discussion FOREIGN KEY (discussion_id) REFERENCES space_discussions (id) ON DELETE CASCADE,
    CONSTRAINT fk_space_comments_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
