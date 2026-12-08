ALTER TABLE documents
    ADD COLUMN processing_status VARCHAR(16) NOT NULL DEFAULT 'READY',
    ADD COLUMN processing_error TEXT NULL,
    ADD COLUMN upload_file_names LONGTEXT NULL,
    ADD COLUMN upload_claim_token CHAR(36) NULL,
    ADD COLUMN upload_next_action_at DATETIME(6) NULL,
    ADD INDEX idx_documents_upload_action (upload_next_action_at, id);
