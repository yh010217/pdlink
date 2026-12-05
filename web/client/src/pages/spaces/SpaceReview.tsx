import { MessageSquare } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  createSpaceDiscussion,
  deleteSpaceComment,
  editSpaceComment,
  replyToSpaceDiscussion,
  resolveSpaceDiscussion,
  type Space,
  type SpaceDiscussion,
} from '@/entities/space';
import { errorMessage } from '@/shared/api';
import { Button, FormError } from '@/shared/ui';
import { SpaceBlocks, spaceBlockElementId } from './SpaceBlocks';
import type { useSpaceDiscussions } from './useSpaceDiscussions';

type Filter = 'open' | 'resolved' | 'all';
type Modify = (action: () => Promise<unknown>) => Promise<boolean>;
const dateFormat = new Intl.DateTimeFormat('ko', { dateStyle: 'short', timeStyle: 'short' });

interface Props {
  space: Space;
  embedSpecUrl?: (specId: string) => string;
  view: ReturnType<typeof useSpaceDiscussions>;
}

export function SpaceReview({ space, embedSpecUrl, view }: Props) {
  const readOnly = Boolean(embedSpecUrl);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('open');
  const [target, setTarget] = useState<string | undefined>();
  const [activeBlock, setActiveBlock] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const panel = useRef<HTMLElement>(null);
  const threads = view.threads ?? [];
  const blockIds = new Set(space.blocks.map((block) => block.id));
  const counts = new Map<string, number>();
  const openThreads = threads.filter((item) => !item.resolved);
  for (const thread of openThreads) {
    if (thread.blockId && !thread.detached) {
      counts.set(thread.blockId, (counts.get(thread.blockId) ?? 0) + 1);
    }
  }
  const shown = threads.filter(
    (thread) =>
      (target === undefined || thread.blockId === target) &&
      (filter === 'all' || thread.resolved === (filter === 'resolved')),
  );

  function showPanel(blockId?: string) {
    setTarget(blockId);
    setActiveBlock(blockId ?? null);
    setOpen(true);
    setFilter('open');
    setComposing(Boolean(blockId) && !readOnly && (counts.get(blockId!) ?? 0) === 0);
    setActionError('');
    window.requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  function jump(blockId: string) {
    setActiveBlock(blockId);
    const element = document.getElementById(spaceBlockElementId(blockId));
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: 'center' });
  }

  async function modify(action: () => Promise<unknown>) {
    if (busy) return false;
    setActionError('');
    setBusy(true);
    try {
      await action();
      view.refresh();
      return true;
    } catch (err) {
      setActionError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(body: string) {
    if (await modify(() => createSpaceDiscussion(space.id, target ?? null, body))) {
      setFilter('open');
      setComposing(false);
      return true;
    }
    return false;
  }

  return (
    <>
      <div className="space-review-toolbar">
        <Button
          size="sm"
          icon={<MessageSquare size={15} />}
          aria-expanded={open}
          aria-controls="space-review-panel"
          onClick={() => (open ? setOpen(false) : showPanel())}
        >
          댓글{openThreads.length > 0 ? ` ${openThreads.length}` : ''}
        </Button>
      </div>
      <div className={`space-review${open ? ' space-review--open' : ''}`}>
        <SpaceBlocks
          blocks={space.blocks}
          embedSpecUrl={embedSpecUrl}
          activeBlockId={open ? activeBlock : null}
          renderDiscussion={(block) => {
            const count = counts.get(block.id) ?? 0;
            if (readOnly && !count) return null;
            return (
              <button
                type="button"
                className={`space-block-comment${count ? ' space-block-comment--with-threads' : ''}`}
                aria-label={count ? `이 블록의 열린 댓글 ${count}개` : '이 블록에 댓글 달기'}
                title={count ? `댓글 ${count}개` : '댓글 달기'}
                onClick={() => showPanel(block.id)}
              >
                <MessageSquare size={14} />
                {count > 0 && <span>{count}</span>}
              </button>
            );
          }}
        />
        {open && (
          <aside
            id="space-review-panel"
            ref={panel}
            className="space-review-panel"
            tabIndex={-1}
            aria-label="Space 댓글"
          >
            <div className="space-review-panel-head">
              <strong>{target ? '블록 댓글' : 'Space 댓글'}</strong>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                닫기
              </Button>
            </div>
            <div className="space-block-toolbar">
              {target && (
                <Button size="sm" onClick={() => showPanel()}>
                  전체 댓글
                </Button>
              )}
              <select
                aria-label="댓글 상태"
                value={filter}
                onChange={(event) => setFilter(event.target.value as Filter)}
              >
                <option value="open">미해결</option>
                <option value="resolved">해결됨</option>
                <option value="all">모든 상태</option>
              </select>
              <Button size="sm" disabled={view.loading} onClick={view.refresh}>
                새로고침
              </Button>
            </div>
            {view.loading && (
              <p className="muted small" role="status">
                댓글을 불러오는 중…
              </p>
            )}
            {view.error && <FormError message={view.error} />}
            {actionError && <FormError message={actionError} />}
            {readOnly && <p className="muted small">댓글을 작성하려면 웹에서 Space를 여세요.</p>}
            {!readOnly && composing && (
              <CommentForm
                key={target ?? 'page'}
                label={target ? '블록에 새 댓글' : 'Space 전체에 새 댓글'}
                disabled={busy}
                onSubmit={create}
                onCancel={() => setComposing(false)}
              />
            )}
            {!readOnly && !composing && (
              <Button size="sm" onClick={() => setComposing(true)}>
                {target ? '블록에 댓글 달기' : 'Space 전체에 댓글 달기'}
              </Button>
            )}
            {!view.loading && !view.error && !shown.length && (
              <p className="muted small">표시할 스레드가 없습니다.</p>
            )}
            {shown.map((thread) => (
              <DiscussionThread
                key={thread.id}
                spaceId={space.id}
                thread={thread}
                detached={
                  thread.detached || Boolean(thread.blockId && !blockIds.has(thread.blockId))
                }
                jump={jump}
                modify={modify}
                disabled={busy}
                readOnly={readOnly}
              />
            ))}
          </aside>
        )}
      </div>
    </>
  );
}

function DiscussionThread({
  spaceId,
  thread,
  detached,
  jump,
  modify,
  disabled,
  readOnly,
}: {
  spaceId: string;
  thread: SpaceDiscussion;
  detached: boolean;
  jump: (blockId: string) => void;
  modify: Modify;
  disabled: boolean;
  readOnly: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);
  return (
    <section className="space-thread" aria-label="댓글 스레드">
      <div className="space-review-panel-head">
        {thread.blockId && !detached ? (
          <Button size="sm" variant="ghost" onClick={() => jump(thread.blockId!)}>
            본문으로 이동
          </Button>
        ) : (
          <small className="muted">
            {detached ? '대상 블록이 삭제되었거나 합쳐졌습니다' : 'Space 전체'}
          </small>
        )}
        {thread.resolved && <small className="muted">해결됨</small>}
      </div>
      {thread.anchorExcerpt && (
        <blockquote className="space-thread-excerpt">{thread.anchorExcerpt}</blockquote>
      )}
      <ol className="space-thread-comments">
        {thread.comments.map((comment) => (
          <li key={comment.id}>
            <div className="space-thread-byline">
              <strong>{comment.author ?? '탈퇴한 사용자'}</strong>
              <time dateTime={comment.createdAt}>
                {dateFormat.format(new Date(comment.createdAt))}
              </time>
              {comment.edited && !comment.deleted && <span>수정됨</span>}
            </div>
            {editing === comment.id && !comment.deleted ? (
              <CommentForm
                label="댓글 수정"
                initial={comment.body}
                disabled={disabled}
                onCancel={() => setEditing(null)}
                onSubmit={async (body) => {
                  const saved = await modify(() =>
                    editSpaceComment(spaceId, thread.id, comment.id, body),
                  );
                  if (saved) setEditing(null);
                  return saved;
                }}
              />
            ) : (
              <p className={`space-comment-text${comment.deleted ? ' muted' : ''}`}>
                {comment.deleted ? '삭제된 댓글입니다.' : comment.body}
              </p>
            )}
            {!readOnly && comment.mine && !comment.deleted && editing !== comment.id && (
              <div className="space-block-toolbar">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => setEditing(comment.id)}
                >
                  수정
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => {
                    if (window.confirm('이 댓글을 삭제할까요?')) {
                      void modify(() => deleteSpaceComment(spaceId, thread.id, comment.id));
                    }
                  }}
                >
                  삭제
                </Button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {!readOnly && (
        <>
          {replying && !thread.resolved && (
            <CommentForm
              label="답글"
              disabled={disabled}
              onSubmit={async (body) => {
                const saved = await modify(() => replyToSpaceDiscussion(spaceId, thread.id, body));
                if (saved) setReplying(false);
                return saved;
              }}
              onCancel={() => setReplying(false)}
            />
          )}
          <div className="space-block-toolbar">
            {!replying && !thread.resolved && (
              <Button size="sm" disabled={disabled} onClick={() => setReplying(true)}>
                답글
              </Button>
            )}
            <Button
              size="sm"
              disabled={disabled}
              onClick={() =>
                void modify(() => resolveSpaceDiscussion(spaceId, thread.id, !thread.resolved))
              }
            >
              {thread.resolved ? '다시 열기' : '해결'}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function CommentForm({
  label,
  initial = '',
  disabled,
  onSubmit,
  onCancel,
}: {
  label: string;
  initial?: string;
  disabled: boolean;
  onSubmit: (text: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [text, setText] = useState(initial);
  return (
    <form
      className="space-comment-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && text.trim()) {
          void onSubmit(text.trim()).then((saved) => {
            if (saved) setText('');
          });
        }
      }}
    >
      <label className="form-field">
        <span>{label}</span>
        <textarea
          rows={3}
          maxLength={4000}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="space-block-toolbar">
        <Button size="sm" type="submit" variant="brand" disabled={disabled || !text.trim()}>
          등록
        </Button>
        <Button size="sm" disabled={disabled} onClick={onCancel}>
          취소
        </Button>
      </div>
    </form>
  );
}
