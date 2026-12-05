import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { createSpec, type SpecDetail, type SpecPosition } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { Button, FormError, Modal } from '@/shared/ui';

interface CreateSpecDialogProps {
  docId: string;
  pageNumber: number;
  position: SpecPosition;
  onCreated: (spec: SpecDetail) => void;
  onCancel: () => void;
}

/** 박스를 그린 뒤 이름·설명 입력 → 저장 시 SPEC-n 발급 (T1-07). Esc 취소, Ctrl+Enter 저장. */
export function CreateSpecDialog({
  docId,
  pageNumber,
  position,
  onCreated,
  onCancel,
}: CreateSpecDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createSpec(docId, {
        pageNumber,
        name: name.trim(),
        description: description.trim() || undefined,
        position,
      });
      onCreated(created);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void save();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void save();
    }
  };

  return (
    <Modal title={`새 핀 · ${pageNumber}페이지`} onClose={onCancel}>
      <form className="form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <label className="form-field">
          <span className="form-field-label">
            이름 <small>필수</small>
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            required
          />
        </label>
        <label className="form-field">
          <span>설명</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={5}
          />
        </label>
        {error && <FormError message={error} />}
        <div className="form-actions">
          <span className="muted small">Ctrl+Enter 저장 · Esc 취소</span>
          <span className="spacer" />
          <Button onClick={onCancel} disabled={saving}>
            취소
          </Button>
          <Button type="submit" variant="brand" disabled={saving || !name.trim()}>
            {saving ? '저장 중…' : '저장'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
