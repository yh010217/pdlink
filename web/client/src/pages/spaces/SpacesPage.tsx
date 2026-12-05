import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  createSpace,
  fetchSpace,
  fetchSpaces,
  updateSpace,
  type Space,
  type SpaceInput,
  type SpaceSummary,
} from '@/entities/space';
import { fetchSpec } from '@/entities/spec';
import { SpaceFavoriteButton, useSpaceFavorites } from '@/features/space-favorites';
import { errorMessage } from '@/shared/api';
import { copyText, postToParent } from '@/shared/lib';
import {
  Button,
  EmptyState,
  FormError,
  IconArrowLeft,
  IconChevronRight,
  IconCopy,
  IconEdit,
  IconExternal,
  IconLayers,
  IconLink,
  IconPlus,
  IconStar,
  LoadingState,
  SwapIcon,
  toast,
} from '@/shared/ui';
import { RelatedChanges } from '@/widgets/related-changes';
import { SpaceMarkdown } from './SpaceMarkdown';
import { SpaceSpecLink, SpaceSpecPreviews } from './SpaceSpecPreview';

export function SpacesPage() {
  const [spaces, setSpaces] = useState<SpaceSummary[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    fetchSpaces(request.signal)
      .then(setSpaces)
      .catch((err) => {
        if (!request.signal.aborted) setError(errorMessage(err));
      });
    return () => request.abort();
  }, []);

  return (
    <section className="space-page">
      <div className="page-head">
        <div className="page-heading">
          <h1>Spaces</h1>
          <p className="muted">여러 SPEC과 변경을 한 작업 페이지에서 확인합니다.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn--has-icon" to="/spaces/new">
            <IconPlus size={16} />새 Space
          </Link>
        </div>
      </div>

      {error && <FormError message={error} />}
      {!error && !spaces && <LoadingState label="Spaces를 불러오는 중…" centered />}

      {spaces && spaces.length === 0 && (
        <EmptyState
          icon={<IconLayers size={20} />}
          title="아직 Space가 없습니다"
          description="관련된 SPEC과 구현 변경을 한 곳에 정리하는 작업 페이지를 만들어 보세요."
          action={
            <Link className="btn btn--has-icon" to="/spaces/new">
              <IconPlus size={16} />새 Space 만들기
            </Link>
          }
        />
      )}

      {spaces && spaces.length > 0 && <SpaceList spaces={spaces} />}
    </section>
  );
}

export function FavoriteSpacesPage() {
  const { favorites, error, retry } = useSpaceFavorites();

  return (
    <section className="space-page">
      <div className="page-head">
        <div className="page-heading">
          <h1>자주 쓰는 Space</h1>
          <p className="muted">별표로 등록한 Space를 모아 봅니다.</p>
        </div>
        <Link className="btn" to="/spaces">
          전체 Spaces
        </Link>
      </div>
      {error && (
        <>
          <FormError message={`자주 쓰는 Space를 불러오지 못했습니다. ${error}`} />
          <Button onClick={retry}>다시 시도</Button>
        </>
      )}
      {!error && !favorites && <LoadingState label="자주 쓰는 Space를 불러오는 중…" centered />}
      {favorites?.length === 0 && (
        <EmptyState
          icon={<IconStar size={20} />}
          title="등록한 Space가 없습니다"
          description="Spaces 목록이나 상세 화면에서 별표를 눌러 추가하세요."
        />
      )}
      {favorites && favorites.length > 0 && <SpaceList spaces={favorites} />}
    </section>
  );
}

function SpaceList({ spaces }: { spaces: SpaceSummary[] }) {
  return (
    <ul className="space-list">
      {spaces.map((space) => (
        <li key={space.id} className="space-list-item">
          <SpaceFavoriteButton space={space} />
          <Link className="space-list-link" to={`/spaces/${space.id}`}>
            <span className="space-list-title">{space.title}</span>
            <span className="space-list-right">
              <span className="doc-id">{space.id.slice(0, 8)}</span>
              <IconChevronRight size={16} className="space-list-chevron" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SpacePage() {
  return <SpaceRoute embed={false} />;
}

export function EmbedSpacePage() {
  return <SpaceRoute embed />;
}

function SpaceRoute({ embed }: { embed: boolean }) {
  const { id = '' } = useParams();
  return <SpaceDetail key={id} id={id} embed={embed} />;
}

function SpaceDetail({ id, embed }: { id: string; embed: boolean }) {
  const [searchParams] = useSearchParams();
  const fromSpec = searchParams.get('fromSpec') ?? '';
  const previousSpec = embed && /^SPEC-\d+$/.test(fromSpec) ? fromSpec : null;
  const webUrl = `/spaces/${encodeURIComponent(id)}`;
  const returnToSpace = `/embed${webUrl}${previousSpec ? `?fromSpec=${previousSpec}` : ''}`;
  const embedSpecUrl = (specId: string) =>
    `/embed/view/${specId}?returnToSpace=${encodeURIComponent(returnToSpace)}`;

  const [space, setSpace] = useState<Space | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'id' | 'link' | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    if (embed) postToParent({ type: 'spaceChanged', spaceId: id });
  }, [embed, id]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    fetchSpace(id, request.signal)
      .then(setSpace)
      .catch((err) => {
        if (!request.signal.aborted) setError(errorMessage(err));
      });
    return () => request.abort();
  }, [id]);

  async function copy(key: 'id' | 'link', text: string, label: string) {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedKey(null), 1600);
      toast(`${label}를 복사했습니다.`, 'success');
    } else {
      toast('복사하지 못했습니다. 화면에서 값을 선택해 복사하세요.', 'error');
    }
  }

  if (!embed && editing && space) {
    return (
      <SpaceEditor
        space={space}
        onCancel={() => setEditing(false)}
        onSaved={(updated) => {
          setSpace(updated);
          setEditing(false);
          toast('Space를 저장했습니다.', 'success');
        }}
      />
    );
  }

  const roleGroups = (['IMPLEMENTATION', 'REFERENCE'] as const)
    .map((role) => ({
      role,
      specs: space?.roles.filter((item) => item.role === role) ?? [],
    }))
    .filter((group) => group.specs.length > 0);

  return (
    <section className={embed ? 'space-page space-page--embed' : 'space-page'}>
      {embed ? (
        <div className="embed-header">
          {previousSpec && (
            <Link className="btn btn--small btn--has-icon" to={`/embed/view/${previousSpec}`}>
              <IconArrowLeft size={14} />
              {previousSpec}
            </Link>
          )}
          <a
            className="btn btn--small btn--has-icon"
            href={webUrl}
            target="_blank"
            rel="noreferrer"
          >
            <IconExternal size={14} />
            웹에서 열기
          </a>
        </div>
      ) : (
        <div className="space-back">
          <Link to="/spaces" className="link">
            <IconArrowLeft size={15} />
            Spaces 목록
          </Link>
        </div>
      )}

      {error && <FormError message={error} />}
      {!space && !error && <LoadingState label="Space를 불러오는 중…" centered />}

      {space && (
        <>
          <div className="page-head">
            <div className="page-heading">
              <h1>{space.title}</h1>
              <div className="space-detail-meta">
                <code className="doc-id">{space.id}</code>
              </div>
            </div>
            {!embed && (
              <div className="page-actions">
                <SpaceFavoriteButton space={space} />
                <Button
                  icon={<SwapIcon active={copiedKey === 'id'} base={<IconCopy size={15} />} size={15} />}
                  onClick={() => void copy('id', space.id, 'Space ID')}
                >
                  {copiedKey === 'id' ? 'ID 복사됨' : 'ID 복사'}
                </Button>
                <Button
                  icon={
                    <SwapIcon active={copiedKey === 'link'} base={<IconLink size={15} />} size={15} />
                  }
                  onClick={() => void copy('link', window.location.href, '링크')}
                >
                  {copiedKey === 'link' ? '링크 복사됨' : '링크 복사'}
                </Button>
                <Button icon={<IconEdit size={15} />} onClick={() => setEditing(true)}>
                  수정
                </Button>
              </div>
            )}
          </div>

          <SpaceSpecPreviews>
            <p className="space-preview-hint muted">
              SPEC 링크에 마우스를 올리거나 Tab으로 포커스를 둔 뒤 Ctrl을 누르면 미리 볼 수 있습니다.
            </p>
            <article className="space-body">
              <SpaceMarkdown body={space.body} embedSpecUrl={embed ? embedSpecUrl : undefined} />
            </article>
            {roleGroups.length > 0 && (
              <div className="space-roles-wrap">
                {roleGroups.map(({ role, specs }) => (
                  <div className="space-roles" key={role}>
                    <span className="space-roles-label">
                      {role === 'IMPLEMENTATION' ? '구현 대상' : '참고 규칙'}
                    </span>
                    {specs.map(({ specId }) => (
                      <SpaceSpecLink
                        className="spec-chip"
                        key={specId}
                        specId={specId}
                        to={embed ? embedSpecUrl(specId) : undefined}
                      >
                        {specId}
                      </SpaceSpecLink>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </SpaceSpecPreviews>

          <RelatedChanges target={space.id} initiallyOpen />
          {!embed && (
            <p className="muted space-footnote">
              MR·커밋은 IDE의 연결 명령에서 이 Space ID를 지정해 추가할 수 있습니다.
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function NewSpacePage() {
  const navigate = useNavigate();
  return (
    <SpaceEditor
      onCancel={() => void navigate('/spaces')}
      onSaved={(space) => {
        toast('새 Space를 만들었습니다.', 'success');
        void navigate(`/spaces/${space.id}`);
      }}
    />
  );
}

function SpaceEditor({
  space,
  onCancel,
  onSaved,
}: {
  space?: Space;
  onCancel: () => void;
  onSaved: (space: Space) => void;
}) {
  const { updateFavoriteTitle } = useSpaceFavorites();
  const [title, setTitle] = useState(space?.title ?? '');
  const [body, setBody] = useState(space?.body ?? '');
  const [reference, setReference] = useState(
    space?.roles
      .filter((r) => r.role === 'REFERENCE')
      .map((r) => r.specId)
      .join(', ') ?? '',
  );
  const [implementation, setImplementation] = useState(
    space?.roles
      .filter((r) => r.role === 'IMPLEMENTATION')
      .map((r) => r.specId)
      .join(', ') ?? '',
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyField = useRef<HTMLTextAreaElement>(null);
  const [referenceId, setReferenceId] = useState('');
  const [referenceError, setReferenceError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  async function insertReference() {
    if (lookingUp || busy) return;
    const id = referenceId.trim();
    if (!/^SPEC-[1-9]\d{0,18}$/.test(id)) {
      setReferenceError('올바른 SPEC ID를 입력하세요.');
      return;
    }
    setLookingUp(true);
    setReferenceError('');
    try {
      const spec = await fetchSpec(id);
      if (spec.deleted) {
        setReferenceError('삭제된 SPEC입니다.');
        return;
      }
      const field = bodyField.current;
      if (!field) return;
      const label = /[[\]|*_~`<>\\\r\n]/.test(spec.name) ? '' : `|${spec.name}`;
      const mention = `[[spec:${spec.specId}${label}]]`;
      if (
        field.value.length - (field.selectionEnd - field.selectionStart) + mention.length >
        field.maxLength
      ) {
        setReferenceError('본문이 너무 길어 참조를 삽입할 수 없습니다.');
        return;
      }
      field.setRangeText(mention, field.selectionStart, field.selectionEnd, 'end');
      setBody(field.value);
      setReferenceId('');
      field.focus();
    } catch (err) {
      setReferenceError(errorMessage(err));
    } finally {
      setLookingUp(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || lookingUp) return;
    const input: SpaceInput = {
      title: title.trim(),
      body,
      revision: space?.revision,
      roles: [
        ...specIds(reference).map((specId) => ({ specId, role: 'REFERENCE' as const })),
        ...specIds(implementation).map((specId) => ({ specId, role: 'IMPLEMENTATION' as const })),
      ],
    };
    if (!input.title || input.roles.some(({ specId }) => !/^SPEC-[1-9]\d{0,18}$/.test(specId))) {
      setError('제목과 올바른 SPEC ID를 입력하세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const saved = space ? await updateSpace(space.id, input) : await createSpace(input);
      if (space) updateFavoriteTitle(saved);
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section className="space-page">
      <div className="space-back">
        <button type="button" className="btn btn--ghost btn--small btn--has-icon" onClick={onCancel}>
          <IconArrowLeft size={15} />
          돌아가기
        </button>
      </div>
      <div className="page-head">
        <div className="page-heading">
          <h1>{space ? 'Space 수정' : '새 Space'}</h1>
        </div>
      </div>

      <form className="space-editor" onSubmit={save}>
        <label className="form-field">
          <span className="form-field-label">
            제목 <small>필수</small>
          </span>
          <input
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </label>
        <label className="form-field">
          <span>본문 (Markdown)</span>
          <textarea
            ref={bodyField}
            rows={12}
            maxLength={50_000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="[[spec:SPEC-12|취소 조건]]을 적용해 [[spec:SPEC-51]]을 구현한다."
          />
        </label>
        <div className="space-reference-insert">
          <input
            aria-label="삽입할 SPEC ID"
            placeholder="SPEC-12"
            value={referenceId}
            onChange={(event) => setReferenceId(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void insertReference();
              }
            }}
          />
          <Button
            size="sm"
            disabled={busy || lookingUp}
            onClick={() => void insertReference()}
          >
            {lookingUp ? '확인 중…' : '참조 삽입'}
          </Button>
        </div>
        {referenceError && <FormError message={referenceError} />}
        <label className="form-field">
          <span>참고 SPEC</span>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="SPEC-12, SPEC-37"
          />
        </label>
        <label className="form-field">
          <span>구현 대상 SPEC</span>
          <input
            value={implementation}
            onChange={(e) => setImplementation(e.target.value)}
            placeholder="SPEC-51"
          />
        </label>
        {error && <FormError message={error} />}
        <div className="form-actions">
          <Button disabled={busy} onClick={onCancel}>
            취소
          </Button>
          <Button type="submit" variant="brand" disabled={busy || lookingUp}>
            {busy ? '저장 중…' : '저장'}
          </Button>
        </div>
      </form>
    </section>
  );
}

function specIds(text: string) {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}
