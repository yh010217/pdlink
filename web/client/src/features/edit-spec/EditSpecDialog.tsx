import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { deleteSpec, updateSpec, type Spec, type SpecDetail } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { Button, ConfirmDialog, FormError, Modal } from '@/shared/ui';

interface EditSpecDialogProps {
  spec: Spec;
  onSaved: (spec: SpecDetail) => void;
  onDeleted: (specId: string) => void;
  onCancel: () => void;
}

/** 핀 이름·설명 수정 / 삭제 (T1-08). 삭제는 soft delete — ID는 재사용되지 않는다. */
export function EditSpecDialog({ spec, onSaved, onDeleted, onCancel }: EditSpecDialogProps) {
  const [name, setName] = useState(spec.name);
  const [description, setDescription] = useState(spec.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      onSaved(
        await updateSpec(spec.specId, { name: name.trim(), description: description.trim() }),
      );
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteSpec(spec.specId);
      onDeleted(spec.specId);
    } catch (err) {
      setConfirmDelete(false);
      setError(errorMessage(err));
      setBusy(false);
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

  if (confirmDelete) {
    return (
      <ConfirmDialog
        title={`${spec.specId}를 삭제할까요?`}
        message={`"${spec.name}" 핀을 삭제합니다.`}
        warning='코드 주석에서 이 ID를 참조하고 있을 수 있습니다. 삭제 후에도 링크는 "삭제된 스펙"으로 표시되고, ID는 다시 쓰이지 않습니다.'
        confirmLabel={busy ? '삭제 중…' : '삭제'}
        danger
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => !busy && setConfirmDelete(false)}
      />
    );
  }

  return (
    <Modal title={`${spec.specId} 수정`} onClose={onCancel}>
      <form className="form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <label className="form-field">
          <span>이름</span>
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
          <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            삭제
          </Button>
          <span className="spacer" />
          <Button onClick={onCancel} disabled={busy}>
            취소
          </Button>
          <Button type="submit" variant="brand" disabled={busy || !name.trim()}>
            {busy ? '저장 중…' : '저장'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
