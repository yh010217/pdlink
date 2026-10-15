import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { deleteSpec, updateSpec, type Spec, type SpecDetail } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { Modal } from '@/shared/ui';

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
    const message =
      `${spec.specId}를 삭제할까요?\n\n` +
      '코드 주석에서 이 ID를 참조하고 있을 수 있습니다. 삭제 후에도 링크는 "삭제된 스펙"으로 표시되고, ID는 다시 쓰이지 않습니다.';
    if (!window.confirm(message)) return;
    setBusy(true);
    try {
      await deleteSpec(spec.specId);
      onDeleted(spec.specId);
    } catch (err) {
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

  return (
    <Modal title={`${spec.specId} 수정`} onClose={onCancel}>
      <form className="form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <label className="form-field">
          이름
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            required
          />
        </label>
        <label className="form-field">
          설명
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={5}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>
            삭제
          </button>
          <span className="spacer" />
          <button type="button" className="btn" onClick={onCancel}>
            취소
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy || !name.trim()}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  );
}
