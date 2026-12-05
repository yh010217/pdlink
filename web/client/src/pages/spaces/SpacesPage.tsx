import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { createSpace, fetchSpace, fetchSpaces, updateSpace, type Space, type SpaceInput, type SpaceSummary } from '@/entities/space';
import { errorMessage } from '@/shared/api';
import { RelatedChanges } from '@/widgets/related-changes';
import { SpaceMarkdown } from './SpaceMarkdown';

export function SpacesPage() {
  const [spaces, setSpaces] = useState<SpaceSummary[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const request = new AbortController();
    fetchSpaces(request.signal).then(setSpaces).catch(err => {
      if (!request.signal.aborted) setError(errorMessage(err));
    });
    return () => request.abort();
  }, []);

  return (
    <section className="space-page">
      <div className="page-head">
        <div className="page-heading"><h1>Spaces</h1><p>여러 SPEC과 변경을 한 작업 페이지에서 확인합니다.</p></div>
        <Link className="btn btn--brand" to="/spaces/new">새 Space</Link>
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !spaces && <p className="muted">불러오는 중…</p>}
      {spaces?.length === 0 && <p className="muted">아직 Space가 없습니다.</p>}
      <ul className="space-list">
        {spaces?.map(space => <li key={space.id}><Link to={`/spaces/${space.id}`}>{space.title}</Link></li>)}
      </ul>
    </section>
  );
}

export function SpacePage() {
  const { id = '' } = useParams();
  return <SpaceDetail key={id} id={id} />;
}

function SpaceDetail({ id }: { id: string }) {
  const [space, setSpace] = useState<Space | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  useEffect(() => {
    const request = new AbortController();
    fetchSpace(id, request.signal).then(setSpace).catch(err => {
      if (!request.signal.aborted) setError(errorMessage(err));
    });
    return () => request.abort();
  }, [id]);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(`${label} 복사됨`);
    } catch {
      setCopyStatus('복사하지 못했습니다. 화면에서 값을 선택해 복사하세요.');
    }
  }

  if (editing && space) return <SpaceEditor space={space} onCancel={() => setEditing(false)} onSaved={updated => {
    setSpace(updated);
    setEditing(false);
  }} />;
  return (
    <section className="space-page">
      <Link to="/spaces">← Spaces</Link>
      {error && <p role="alert">{error}</p>}
      {!space && !error && <p className="muted">불러오는 중…</p>}
      {space && (
        <>
          <div className="page-head">
            <div className="page-heading"><h1>{space.title}</h1><code>{space.id}</code></div>
            <div className="page-actions">
              <button className="btn" onClick={() => void copy(space.id, 'ID')}>ID 복사</button>
              <button className="btn" onClick={() => void copy(window.location.href, '링크')}>링크 복사</button>
              <button className="btn" onClick={() => setEditing(true)}>수정</button>
            </div>
          </div>
          <small role="status">{copyStatus}</small>
          <article className="space-body"><SpaceMarkdown body={space.body} /></article>
          {(['IMPLEMENTATION', 'REFERENCE'] as const).map(role => {
            const specs = space.roles.filter(item => item.role === role);
            if (!specs.length) return null;
            return (
              <div className="space-roles" key={role}>
                <strong>{role === 'IMPLEMENTATION' ? '구현 대상' : '참고 규칙'}</strong>
                {specs.map(({ specId }) => <Link className="spec-chip" key={specId} to={`/view/${specId}`}>{specId}</Link>)}
              </div>
            );
          })}
          <RelatedChanges target={space.id} initiallyOpen />
          <p className="muted">MR·커밋은 IDE의 연결 명령에서 이 Space ID를 지정해 추가할 수 있습니다.</p>
        </>
      )}
    </section>
  );
}

export function NewSpacePage() {
  const navigate = useNavigate();
  return <SpaceEditor onCancel={() => void navigate('/spaces')} onSaved={space => void navigate(`/spaces/${space.id}`)} />;
}

function SpaceEditor({ space, onCancel, onSaved }: { space?: Space; onCancel: () => void; onSaved: (space: Space) => void }) {
  const [title, setTitle] = useState(space?.title ?? '');
  const [body, setBody] = useState(space?.body ?? '');
  const [reference, setReference] = useState(space?.roles.filter(r => r.role === 'REFERENCE').map(r => r.specId).join(', ') ?? '');
  const [implementation, setImplementation] = useState(space?.roles.filter(r => r.role === 'IMPLEMENTATION').map(r => r.specId).join(', ') ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const input: SpaceInput = {
      title: title.trim(),
      body,
      revision: space?.revision,
      roles: [
        ...specIds(reference).map(specId => ({ specId, role: 'REFERENCE' as const })),
        ...specIds(implementation).map(specId => ({ specId, role: 'IMPLEMENTATION' as const })),
      ],
    };
    if (!input.title || input.roles.some(({ specId }) => !/^SPEC-[1-9]\d{0,18}$/.test(specId))) {
      setError('제목과 올바른 SPEC ID를 입력하세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      onSaved(space ? await updateSpace(space.id, input) : await createSpace(input));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section className="space-page">
      <h1>{space ? 'Space 수정' : '새 Space'}</h1>
      <form className="space-editor" onSubmit={save}>
        <label className="form-field">제목<input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label className="form-field">본문 (Markdown)
          <textarea rows={12} maxLength={50_000} value={body} onChange={e => setBody(e.target.value)}
            placeholder="SPEC-12와 SPEC-37을 활용해서 SPEC-51을 구현한다." />
        </label>
        <label className="form-field">참고 SPEC<input value={reference} onChange={e => setReference(e.target.value)} placeholder="SPEC-12, SPEC-37" /></label>
        <label className="form-field">구현 대상 SPEC<input value={implementation} onChange={e => setImplementation(e.target.value)} placeholder="SPEC-51" /></label>
        {error && <p role="alert">{error}</p>}
        <div className="page-actions">
          <button type="submit" className="btn btn--brand" disabled={busy}>저장</button>
          <button type="button" className="btn" disabled={busy} onClick={onCancel}>취소</button>
        </div>
      </form>
    </section>
  );
}

function specIds(text: string) {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}
