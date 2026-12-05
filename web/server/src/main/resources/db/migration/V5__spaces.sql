CREATE TABLE spaces (
    id         VARCHAR(42)  NOT NULL PRIMARY KEY,
    title      VARCHAR(200) NOT NULL,
    body       MEDIUMTEXT   NOT NULL,
    revision   INT          NOT NULL DEFAULT 1,
    updated_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE space_specs (
    space_id VARCHAR(42) NOT NULL,
    spec_id  BIGINT      NOT NULL,
    role     VARCHAR(20) NOT NULL,
    PRIMARY KEY (space_id, spec_id, role),
    INDEX idx_space_specs_spec (spec_id, space_id),
    CONSTRAINT fk_space_specs_space FOREIGN KEY (space_id) REFERENCES spaces (id) ON DELETE CASCADE,
    CONSTRAINT fk_space_specs_spec FOREIGN KEY (spec_id) REFERENCES specs (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
