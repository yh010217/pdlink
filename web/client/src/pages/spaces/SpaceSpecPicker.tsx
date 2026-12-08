import { useEffect, useState } from 'react';
import { fetchDocuments, type DocumentSummary } from '@/entities/document';
import { fetchSpecs, type Spec } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { Button, FormError, Modal, SearchField } from '@/shared/ui';

type PickedSpec = Pick<Spec, 'specId' | 'name'>;
type Results<T> = { items: T[] } | { error: string } | null;

export function SpaceSpecPicker({
  onClose,
  onInsert,
}: {
  onClose: () => void;
  onInsert: (specs: PickedSpec[], card: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [documents, setDocuments] = useState<Results<DocumentSummary>>(null);
  const [documentAttempt, setDocumentAttempt] = useState(0);
  const [active, setActive] = useState<DocumentSummary | null>(null);
  const [selected, setSelected] = useState<Map<string, PickedSpec & { documentTitle: string }>>(
    () => new Map(),
  );

  useEffect(() => {
    const request = new AbortController();
    fetchDocuments(request.signal)
      .then((items) => {
        if (!request.signal.aborted) setDocuments({ items });
      })
      .catch((err) => {
        if (!request.signal.aborted) setDocuments({ error: errorMessage(err) });
      });
    return () => request.abort();
  }, [documentAttempt]);

  const term = query.trim().toLowerCase();
  const visible =
    documents && 'items' in documents
      ? documents.items.filter(
          (doc) =>
            doc.processingStatus === 'READY' &&
            (doc.title.toLowerCase().includes(term) || doc.docId.toLowerCase() === term),
        )
      : [];

  function toggle(spec: PickedSpec, documentTitle: string) {
    setSelected((previous) => {
      const next = new Map(previous);
      if (next.has(spec.specId)) next.delete(spec.specId);
      else next.set(spec.specId, { ...spec, documentTitle });
      return next;
    });
  }

  return (
    <Modal title="기획서에서 SPEC 선택" onClose={onClose} wide>
      <div className="space-spec-picker">
        <p className="muted small">기획서를 바꿔도 선택한 SPEC은 유지됩니다.</p>
        <div className="space-spec-picker-columns">
          <section className="space-spec-picker-group">
            <h3>기획서</h3>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="기획서 제목 또는 DOC-n"
              aria-label="기획서 검색"
            />
            {!documents && (
              <p className="muted small" role="status">
                기획서를 불러오는 중…
              </p>
            )}
            {documents && 'error' in documents && (
              <PickerError
                message={documents.error}
                retry={() => {
                  setDocuments(null);
                  setDocumentAttempt((value) => value + 1);
                }}
              />
            )}
            {documents && 'items' in documents && !visible.length && (
              <p className="muted small">
                {term ? '일치하는 기획서가 없습니다.' : '등록된 기획서가 없습니다.'}
              </p>
            )}
            {visible.length > 0 && (
              <ul className="space-spec-picker-list">
                {visible.map((doc) => (
                  <li key={doc.docId}>
                    <button
                      type="button"
                      className="space-spec-picker-row"
                      aria-pressed={active?.docId === doc.docId}
                      onClick={() => setActive(doc)}
                    >
                      <span>{doc.title}</span>
                      <small className="muted">
                        {doc.docId} · SPEC {doc.specCount}개
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {active ? (
            <DocumentSpecs
              key={active.docId}
              document={active}
              selected={selected}
              onToggle={toggle}
            />
          ) : (
            <section className="space-spec-picker-group">
              <h3>SPEC</h3>
              <p className="muted small">기획서를 고르면 여기에서 SPEC을 선택할 수 있습니다.</p>
            </section>
          )}
        </div>
        {selected.size > 0 && (
          <section className="space-spec-picker-group">
            <h3>선택한 SPEC {selected.size}개</h3>
            <ul className="space-spec-picker-list">
              {Array.from(selected.values(), (spec) => (
                <li className="space-spec-picker-selection" key={spec.specId}>
                  <span>
                    {spec.name}{' '}
                    <small className="muted">
                      · {spec.specId} · {spec.documentTitle}
                    </small>
                  </span>
                  <Button
                    size="sm"
                    aria-label={`${spec.specId} 선택 해제`}
                    onClick={() => toggle(spec, spec.documentTitle)}
                  >
                    제거
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="form-actions">
          <Button onClick={onClose}>취소</Button>
          <Button disabled={!selected.size} onClick={() => onInsert([...selected.values()], false)}>
            링크로 삽입
          </Button>
          <Button
            variant="brand"
            disabled={!selected.size}
            onClick={() => onInsert([...selected.values()], true)}
          >
            카드로 삽입
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function DocumentSpecs({
  document,
  selected,
  onToggle,
}: {
  document: DocumentSummary;
  selected: ReadonlyMap<string, PickedSpec>;
  onToggle: (spec: PickedSpec, title: string) => void;
}) {
  const { docId, title } = document;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Results<Spec>>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    fetchSpecs(docId, request.signal)
      .then((items) => {
        if (!request.signal.aborted) setResults({ items });
      })
      .catch((err) => {
        if (!request.signal.aborted) setResults({ error: errorMessage(err) });
      });
    return () => request.abort();
  }, [docId, attempt]);

  const term = query.trim().toLowerCase();
  const visible =
    results && 'items' in results
      ? results.items.filter(
          (spec) =>
            spec.name.toLowerCase().includes(term) || spec.specId.toLowerCase().includes(term),
        )
      : [];

  return (
    <section className="space-spec-picker-group">
      <h3>{title}의 SPEC</h3>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="SPEC 이름 또는 ID"
        aria-label="SPEC 검색"
      />
      {!results && (
        <p className="muted small" role="status">
          SPEC을 불러오는 중…
        </p>
      )}
      {results && 'error' in results && (
        <PickerError
          message={results.error}
          retry={() => {
            setResults(null);
            setAttempt((value) => value + 1);
          }}
        />
      )}
      {results && 'items' in results && !visible.length && (
        <p className="muted small">
          {term ? '일치하는 SPEC이 없습니다.' : '이 기획서에 등록된 SPEC이 없습니다.'}
        </p>
      )}
      {visible.length > 0 && (
        <ul className="space-spec-picker-list">
          {visible.map((spec) => (
            <li key={spec.specId}>
              <label className="space-spec-picker-row space-spec-picker-option">
                <input
                  type="checkbox"
                  checked={selected.has(spec.specId)}
                  onChange={() => onToggle({ specId: spec.specId, name: spec.name }, title)}
                />
                <span>{spec.name}</span>
                <small className="muted">
                  {spec.specId} · {spec.pageNumber}페이지
                </small>
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PickerError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div>
      <FormError message={message} />
      <Button size="sm" onClick={retry}>
        다시 시도
      </Button>
    </div>
  );
}
