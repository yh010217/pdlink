import { Button } from './Button';
import { IconAlertCircle } from './icons';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  /** 추가 주의 안내 (선택) */
  warning?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 삭제 등 위험 동작일 때 확인 단계에서만 강하게 강조 */
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** window.confirm을 대체하는 브랜드 확인 다이얼로그 */
export function ConfirmDialog({
  title,
  message,
  warning,
  confirmLabel = '확인',
  cancelLabel = '취소',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="confirm-message">{message}</p>
      {warning && (
        <div className="confirm-warning" role="note">
          <IconAlertCircle size={16} />
          <span>{warning}</span>
        </div>
      )}
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? 'danger-solid' : 'brand'}
          onClick={onConfirm}
          disabled={busy}
          autoFocus={!danger}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
