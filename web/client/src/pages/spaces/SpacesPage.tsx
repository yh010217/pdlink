import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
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
  IconPlus,
  IconStar,
  LoadingState,
  SwapIcon,
  toast,
} from '@/shared/ui';
import { RelatedChanges } from '@/widgets/related-changes';
import { SpaceBlockEditor } from './SpaceBlockEditor';
import { SpaceRelatedDocuments } from './SpaceRelatedDocuments';
import { SpaceReview } from './SpaceReview';
import { SpaceSpecLink, SpaceSpecPreviews } from './SpaceSpecPreview';
import {
  isSpaceSpecId,
  newSpaceBlock,
  readSpecEmbed,
  spaceBlockElementId,
} from './spaceBlockEditing';
import { useSpaceDiscussions } from './useSpaceDiscussions';

const NO_DISCUSSIONS: ReadonlySet<string> = new Set();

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
  const requestedBlock = searchParams.get('block');
  const fromSpec = searchParams.get('fromSpec') ?? '';
  const previousSpec = embed && /^SPEC-\d+$/.test(fromSpec) ? fromSpec : null;
  const webUrl = `/spaces/${encodeURIComponent(id)}`;
  const returnToSpace = `/embed${webUrl}${previousSpec ? `?fromSpec=${previousSpec}` : ''}`;
  const embedSpecUrl = (specId: string) =>
    `/embed/view/${specId}?returnToSpace=${encodeURIComponent(returnToSpace)}`;

  const [space, setSpace] = useState<Space | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const editAction = useRef<HTMLButtonElement>(null);
  const restoreEditFocus = useRef(false);
  const discussions = useSpaceDiscussions(id, space?.revision);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const linkedBlockId = space?.blocks.find(({ id: blockId }) => blockId === requestedBlock)?.id;

  useEffect(() => {
    if (editing || !linkedBlockId) return;
    const block = document.getElementById(spaceBlockElementId(linkedBlockId));
    block?.focus({ preventScroll: true });
    block?.scrollIntoView({ block: 'center' });
  }, [editing, linkedBlockId]);

  useLayoutEffect(() => {
    if (editing || !restoreEditFocus.current) return;
    restoreEditFocus.current = false;
    editAction.current?.focus();
  }, [editing]);

  function closeEditor() {
    restoreEditFocus.current = true;
    setEditing(false);
  }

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

  async function copyMarkdown(body: string) {
    if (!(await copyText(body))) {
      toast('Markdown을 복사하지 못했습니다.', 'error');
      return;
    }
    setCopiedMarkdown(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedMarkdown(false), 1600);
    toast('Markdown을 복사했습니다.', 'success');
  }

  if (!embed && editing && space) {
    return (
      <SpaceEditor
        space={space}
        discussedBlockIds={
          discussions.threads &&
          new Set(discussions.threads.flatMap((thread) => (thread.blockId ? [thread.blockId] : [])))
        }
        onCancel={closeEditor}
        onSaved={(updated) => {
          setSpace(updated);
          closeEditor();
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
    <section className={embed ? 'space-page space-page--embed' : 'space-page space-page--document'}>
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
              <h1 className="space-document-title">{space.title}</h1>
            </div>
            {!embed && (
              <div className="page-actions">
                <SpaceFavoriteButton space={space} />
              </div>
            )}
          </div>

          <SpaceSpecPreviews>
            <div className="space-roles-wrap" aria-label="관련 기획서 및 SPEC">
              <SpaceRelatedDocuments
                space={space}
                embedReturnUrl={embed ? returnToSpace : undefined}
              />
              {roleGroups.map(({ role, specs }) => (
                <div className="space-roles" key={role}>
                  <span className="space-roles-label">
                    {role === 'IMPLEMENTATION' ? '구현 대상' : '참고 규칙'}
                  </span>
                  <div className="space-role-chips">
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
                </div>
              ))}
            </div>
            <p className="space-preview-hint muted">
              DOC·SPEC 링크에 마우스를 올리거나 Tab으로 포커스를 둔 뒤 Ctrl을 누르면 미리 볼 수
              있습니다.
            </p>
            {requestedBlock && !linkedBlockId && (
              <p className="muted small" role="status">
                링크가 가리키는 블록이 이 Space에 없습니다.
              </p>
            )}
            <SpaceReview
              space={space}
              embedSpecUrl={embed ? embedSpecUrl : undefined}
              view={discussions}
              linkedBlockId={linkedBlockId}
              actions={
                !embed && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={
                        <SwapIcon active={copiedMarkdown} base={<IconCopy size={15} />} size={15} />
                      }
                      onClick={() => void copyMarkdown(space.body)}
                    >
                      {copiedMarkdown ? 'Markdown 복사됨' : 'Markdown 복사'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      ref={editAction}
                      icon={<IconEdit size={15} />}
                      onClick={() => setEditing(true)}
                    >
                      수정
                    </Button>
                  </>
                )
              }
            />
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
  discussedBlockIds,
}: {
  space?: Space;
  onCancel: () => void;
  onSaved: (space: Space) => void;
  discussedBlockIds?: ReadonlySet<string>;
}) {
  const { updateFavoriteTitle } = useSpaceFavorites();
  const [title, setTitle] = useState(space?.title ?? '');
  const [blocks, setBlocks] = useState(() =>
    space?.blocks.length ? space.blocks : [newSpaceBlock()],
  );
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
  const [pendingBlocks, setPendingBlocks] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    if (space) form.current?.focus({ preventScroll: true });
  }, [space]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || pendingBlocks) return;
    const input: SpaceInput = {
      title: title.trim(),
      blocks: blocks.map((block) =>
        block.type === 'PARAGRAPH' ? (readSpecEmbed(block.text) ?? block) : block,
      ),
      revision: space?.revision,
      roles: [
        ...specIds(reference).map((specId) => ({ specId, role: 'REFERENCE' as const })),
        ...specIds(implementation).map((specId) => ({ specId, role: 'IMPLEMENTATION' as const })),
      ],
    };
    if (!input.title || input.roles.some(({ specId }) => !isSpaceSpecId(specId))) {
      setError('제목과 올바른 SPEC ID를 입력하세요.');
      return;
    }
    if (
      input.blocks.length > 2_000 ||
      input.blocks.reduce((size, block) => size + block.text.length, 0) > 50_000
    ) {
      setError('본문은 2,000개 블록, 50,000자까지 저장할 수 있습니다.');
      return;
    }
    if (input.blocks.some((block, index) => block !== blocks[index])) {
      setBlocks(input.blocks);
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
    <section className="space-page space-page--document">
      <div className="space-back">
        <button
          type="button"
          className="link space-back-button"
          disabled={busy || pendingBlocks}
          onClick={onCancel}
        >
          <IconArrowLeft size={15} />
          {space ? '조회로 돌아가기' : 'Spaces 목록'}
        </button>
      </div>

      <form ref={form} className="space-editor" tabIndex={-1} onSubmit={save}>
        <div className="page-head">
          <div className="page-heading space-editor-heading">
            <h1>
              <textarea
                className="space-document-title space-title-field"
                aria-label={space ? 'Space 제목 수정' : '새 Space 제목'}
                placeholder="새 Space 제목"
                required
                rows={1}
                maxLength={200}
                value={title}
                onChange={(event) => setTitle(event.target.value.replace(/[\r\n]+/g, ' '))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                    event.preventDefault();
                }}
                autoFocus={!space}
              />
            </h1>
          </div>
        </div>
        <SpaceSpecPreviews>
          <div className="space-roles-wrap space-editor-roles" aria-label="관련 기획서 및 SPEC">
            {space && <SpaceRelatedDocuments space={space} editing />}
            <label className="space-roles">
              <span className="space-roles-label">구현 대상</span>
              <input
                value={implementation}
                onChange={(event) => setImplementation(event.target.value)}
                placeholder="SPEC-51"
              />
            </label>
            <label className="space-roles">
              <span className="space-roles-label">참고 규칙</span>
              <input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="SPEC-12, SPEC-37"
              />
            </label>
          </div>
          {error && <FormError message={error} />}
          <SpaceBlockEditor
            blocks={blocks}
            savedSpace={space}
            onChange={setBlocks}
            disabled={busy}
            onPending={setPendingBlocks}
            discussedBlockIds={space ? discussedBlockIds : NO_DISCUSSIONS}
            actions={
              <>
                <Button size="sm" variant="ghost" onClick={onCancel}>
                  취소
                </Button>
                <Button size="sm" type="submit" variant="brand">
                  {busy ? '저장 중…' : '저장'}
                </Button>
              </>
            }
          />
        </SpaceSpecPreviews>
      </form>
    </section>
  );
}

function specIds(text: string) {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}
