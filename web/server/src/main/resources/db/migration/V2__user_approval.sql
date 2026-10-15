-- T1-14 회원 승인 구조 (C-21). 현재는 승인 여부로 기능 차별 없음 (devpbara.auth.approval-required=false)
ALTER TABLE users
    ADD COLUMN status      VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING | APPROVED' AFTER role,
    ADD COLUMN approved_at DATETIME(6) NULL AFTER status,
    ADD COLUMN approved_by BIGINT      NULL AFTER approved_at,
    ADD CONSTRAINT fk_users_approved_by FOREIGN KEY (approved_by) REFERENCES users (id);
