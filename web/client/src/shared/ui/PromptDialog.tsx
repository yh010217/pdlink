import { useState, type FormEvent } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface PromptDialogProps {
  title: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  maxLength?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

/** window.prompt를 대체하는 단일 입력 다이얼로그 */
export function PromptDialog({
  title,
  label,
  initialValue = '',
  placeholder,
  maxLength = 200,
  confirmLabel = '저장',
  cancelLabel = '취소',
  busy = false,
  onConfirm,
  onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState(initialValue);
  const trimmed = value.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed || busy) return;
    onConfirm(trimmed);
  };

  return (
    <Modal title={title} onClose={onCancel}>
      <form className="form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>{label}</span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={busy}
            autoFocus
            required
          />
        </label>
        <div className="form-actions">
          <Button onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant="brand" disabled={busy || !trimmed}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
