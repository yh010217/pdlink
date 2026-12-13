import { Check, MessageSquare, Pencil, Plus, RotateCcw, Send, Trash2, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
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
import { Button, FormError, IconButton, IconRefresh } from '@/shared/ui';
import { SpaceBlocks } from './SpaceBlocks';
import { spaceBlockElementId } from './spaceBlockEditing';
import type { useSpaceDiscussions } from './useSpaceDiscussions';

type Filter = 'open' | 'resolved' | 'all';
type Modify = (action: () => Promise<unknown>) => Promise<boolean>;
const dateFormat = new Intl.DateTimeFormat('ko', { dateStyle: 'short', timeStyle: 'short' });
const VIEWPORT_MARGIN = 12;
const PANEL_WIDTH = 344;

interface Props {
  space: Space;
  embedSpecUrl?: (specId: string) => string;
  view: ReturnType<typeof useSpaceDiscussions>;
  actions?: ReactNode;
}

export function SpaceReview({ space, embedSpecUrl, view, actions }: Props) {
  const readOnly = Boolean(embedSpecUrl);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [filter, setFilter] = useState<Filter>('open');
  const [target, setTarget] = useState<string | undefined>();
  const [activeBlock, setActiveBlock] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const region = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const addComment = useRef<HTMLButtonElement>(null);
  const newCommentField = useRef<HTMLTextAreaElement>(null);
  const panelId = useId();
  const threads = view.threads ?? [];
  const blockIds = new Set(space.blocks.map((block) => block.id));
  const counts = new Map<string, { total: number; open: number }>();
  for (const { blockId, detached, resolved } of threads) {
    if (!blockId || detached) continue;
    const count = counts.get(blockId) ?? { total: 0, open: 0 };
    count.total++;
    if (!resolved) count.open++;
    counts.set(blockId, count);
  }
  const shown = threads.filter(
    (thread) =>
      (target === undefined || thread.blockId === target) &&
      (filter === 'all' || thread.resolved === (filter === 'resolved')),
  );

  useLayoutEffect(() => {
    const sheet = region.current;
    const card = panel.current;
    if (!anchor || !sheet || !card) return;

    function place(trigger: HTMLElement, body: HTMLElement, popover: HTMLElement) {
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const triggerRect = trigger.getBoundingClientRect();
      const rightEdge = Math.max(body.getBoundingClientRect().right, triggerRect.right);
      const sideLeft = rightEdge + VIEWPORT_MARGIN;
      const sideWidth = viewportWidth - sideLeft - VIEWPORT_MARGIN;
      const beside = sideWidth >= 280;
      const width = Math.min(PANEL_WIDTH, beside ? sideWidth : viewportWidth - 2 * VIEWPORT_MARGIN);
      popover.style.width = `${width}px`;
      const left = beside ? sideLeft : viewportWidth - width - VIEWPORT_MARGIN;
      const anchorTop = trigger.closest('.space-block') ? triggerRect.top : triggerRect.bottom + 8;
      const top = Math.max(
        VIEWPORT_MARGIN,
        Math.min(anchorTop, viewportHeight - popover.offsetHeight - VIEWPORT_MARGIN),
      );
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    }

    const update = () => place(anchor, sheet, card);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(sheet);
    observer.observe(card);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [anchor]);

  function closePanel() {
    setAnchor(null);
    anchor?.focus({ preventScroll: true });
  }

  function showPanel(trigger: HTMLButtonElement, blockId?: string) {
    if (anchor === trigger && target === blockId) {
      closePanel();
      return;
    }
    const count = blockId ? counts.get(blockId) : undefined;
    setAnchor(trigger);
    setTarget(blockId);
    setActiveBlock(blockId ?? null);
    setFilter(blockId && !count?.open && count?.total ? 'resolved' : 'open');
    setComposing(Boolean(blockId) && !readOnly && !count);
    setActionError('');
    window.requestAnimationFrame(() => {
      if (!panel.current?.contains(document.activeElement))
        panel.current?.focus({ preventScroll: true });
    });
  }

  function jump(blockId: string) {
    setActiveBlock(blockId);
    const element = document.getElementById(spaceBlockElementId(blockId));
    const marker = element?.querySelector<HTMLButtonElement>('.space-block-comment');
    if (marker) setAnchor(marker);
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
      window.requestAnimationFrame(() => addComment.current?.focus({ preventScroll: true }));
      return true;
    }
    return false;
  }

  return (
    <>
      <div className="space-review-toolbar">
        {actions}
        <Button
          size="sm"
          variant="ghost"
          icon={<MessageSquare size={15} />}
          aria-haspopup="dialog"
          aria-expanded={Boolean(anchor) && target === undefined}
          aria-controls={anchor ? panelId : undefined}
          onClick={(event) =>
            anchor && target === undefined ? closePanel() : showPanel(event.currentTarget)
          }
        >
          댓글 <span className="space-review-count">{threads.length}</span>
        </Button>
      </div>
      <div ref={region}>
        <SpaceBlocks
          blocks={space.blocks}
          embedSpecUrl={embedSpecUrl}
          activeBlockId={anchor ? activeBlock : null}
          renderDiscussion={(block) => {
            const count = counts.get(block.id);
            const selected = Boolean(anchor) && activeBlock === block.id;
            if (readOnly && !count) return null;
            return (
              <button
                type="button"
                className={`space-block-comment${count ? ' space-block-comment--with-threads' : ''}${count && !count.open ? ' space-block-comment--resolved' : ''}`}
                aria-label={
                  count ? `이 블록의 댓글 스레드 ${count.total}개` : '이 블록에 댓글 달기'
                }
                aria-haspopup="dialog"
                aria-expanded={selected}
                aria-controls={selected ? panelId : undefined}
                title={count ? `댓글 스레드 ${count.total}개` : '댓글 달기'}
                onClick={(event) => showPanel(event.currentTarget, block.id)}
              >
                <MessageSquare size={14} />
                {count && <span>{count.total}</span>}
              </button>
            );
          }}
        />
      </div>
      {anchor &&
        createPortal(
          <aside
            id={panelId}
            ref={panel}
            className="space-review-panel"
            tabIndex={-1}
            role="dialog"
            aria-label={target ? '선택한 블록의 댓글' : 'Space 댓글'}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                event.stopPropagation();
                closePanel();
              }
            }}
          >
            <div className="space-review-panel-head">
              {target === undefined && (
                <strong>
                  댓글 <span className="space-review-count">{threads.length}</span>
                </strong>
              )}
              <div className="space-review-actions">
                <select
                  aria-label="댓글 상태"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as Filter)}
                >
                  <option value="open">미해결</option>
                  <option value="resolved">해결됨</option>
                  <option value="all">모든 상태</option>
                </select>
                <IconButton
                  aria-label="댓글 새로고침"
                  title="댓글 새로고침"
                  disabled={view.loading}
                  onClick={view.refresh}
                >
                  <IconRefresh size={14} />
                </IconButton>
                {!readOnly && (
                  <IconButton
                    ref={addComment}
                    aria-label={target ? '블록에 댓글 달기' : 'Space 전체에 댓글 달기'}
                    title={target ? '블록에 댓글 달기' : 'Space 전체에 댓글 달기'}
                    aria-expanded={composing}
                    active={composing}
                    disabled={busy}
                    onClick={() => {
                      if (composing) {
                        newCommentField.current?.focus();
                      } else {
                        setComposing(true);
                      }
                    }}
                  >
                    <Plus size={16} />
                  </IconButton>
                )}
                <IconButton aria-label="댓글 닫기" title="댓글 닫기" onClick={closePanel}>
                  <X size={16} />
                </IconButton>
              </div>
            </div>
            <div className="space-review-content">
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
                  fieldRef={newCommentField}
                  label="새 댓글"
                  disabled={busy}
                  onSubmit={create}
                  onCancel={() => {
                    setComposing(false);
                    addComment.current?.focus();
                  }}
                />
              )}
              {!composing && !view.loading && !view.error && !shown.length && (
                <p className="muted small">
                  {filter === 'resolved'
                    ? '해결된 댓글이 없습니다.'
                    : filter === 'open'
                      ? '미해결 댓글이 없습니다.'
                      : '댓글이 없습니다.'}
                </p>
              )}
              {shown.map((thread) => (
                <DiscussionThread
                  key={thread.id}
                  spaceId={space.id}
                  thread={thread}
                  showAnchor={target === undefined}
                  detached={
                    thread.detached || Boolean(thread.blockId && !blockIds.has(thread.blockId))
                  }
                  jump={jump}
                  modify={modify}
                  disabled={busy}
                  readOnly={readOnly}
                />
              ))}
            </div>
          </aside>,
          document.body,
        )}
    </>
  );
}

function DiscussionThread({
  spaceId,
  thread,
  showAnchor,
  detached,
  jump,
  modify,
  disabled,
  readOnly,
}: {
  spaceId: string;
  thread: SpaceDiscussion;
  showAnchor: boolean;
  detached: boolean;
  jump: (blockId: string) => void;
  modify: Modify;
  disabled: boolean;
  readOnly: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);
  const resolutionLabel = thread.resolved ? '다시 열기' : '해결';
  const resolution = (
    <>
      {thread.resolved && <small className="muted">해결됨</small>}
      {!readOnly && (
        <IconButton
          disabled={disabled}
          aria-label={resolutionLabel}
          title={resolutionLabel}
          onClick={() =>
            void modify(() => resolveSpaceDiscussion(spaceId, thread.id, !thread.resolved))
          }
        >
          {thread.resolved ? <RotateCcw size={14} /> : <Check size={15} />}
        </IconButton>
      )}
    </>
  );

  return (
    <section className="space-thread" aria-label="댓글 스레드">
      {showAnchor && (
        <div className="space-thread-context">
          {thread.blockId && !detached ? (
            <Button size="sm" variant="ghost" onClick={() => jump(thread.blockId!)}>
              본문으로 이동
            </Button>
          ) : (
            <small className="muted">
              {detached ? '대상 블록이 삭제되었거나 합쳐졌습니다' : 'Space 전체'}
            </small>
          )}
          <div className="space-thread-actions">{resolution}</div>
        </div>
      )}
      {showAnchor && thread.anchorExcerpt && (
        <blockquote className="space-thread-excerpt">{thread.anchorExcerpt}</blockquote>
      )}
      {!showAnchor && !thread.comments.length && (
        <div className="space-thread-actions space-thread-resolution">{resolution}</div>
      )}
      <ol className="space-thread-comments">
        {thread.comments.map((comment, index) => {
          const ownerActions =
            !readOnly && comment.mine && !comment.deleted && editing !== comment.id;
          const inlineResolution = !showAnchor && index === 0 && (!readOnly || thread.resolved);
          return (
            <li key={comment.id}>
              <span className="space-comment-avatar" aria-hidden="true">
                {Array.from(comment.author?.trim() ?? '')[0] || '?'}
              </span>
              <div className="space-comment-main">
                <div className="space-thread-byline">
                  <strong>{comment.author ?? '탈퇴한 사용자'}</strong>
                  <time dateTime={comment.createdAt}>
                    {dateFormat.format(new Date(comment.createdAt))}
                  </time>
                  {comment.edited && !comment.deleted && <span>수정됨</span>}
                  {(ownerActions || inlineResolution) && (
                    <div className="space-comment-owner-actions">
                      {ownerActions && (
                        <>
                          <IconButton
                            aria-label="댓글 수정"
                            title="댓글 수정"
                            disabled={disabled}
                            onClick={() => setEditing(comment.id)}
                          >
                            <Pencil size={13} />
                          </IconButton>
                          <IconButton
                            aria-label="댓글 삭제"
                            title="댓글 삭제"
                            disabled={disabled}
                            onClick={() => {
                              if (window.confirm('이 댓글을 삭제할까요?')) {
                                void modify(() =>
                                  deleteSpaceComment(spaceId, thread.id, comment.id),
                                );
                              }
                            }}
                          >
                            <Trash2 size={13} />
                          </IconButton>
                        </>
                      )}
                      {inlineResolution && resolution}
                    </div>
                  )}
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
              </div>
            </li>
          );
        })}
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
          {!replying && !thread.resolved && (
            <Button
              className="space-thread-reply"
              size="sm"
              variant="ghost"
              disabled={disabled}
              onClick={() => setReplying(true)}
            >
              답글 달기
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function CommentForm({
  label,
  fieldRef,
  initial = '',
  disabled,
  onSubmit,
  onCancel,
}: {
  label: string;
  fieldRef?: Ref<HTMLTextAreaElement>;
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
      <textarea
        ref={fieldRef}
        aria-label={label}
        placeholder={`${label}…`}
        rows={2}
        maxLength={4000}
        value={text}
        readOnly={disabled}
        autoFocus
        onChange={(event) => setText(event.target.value)}
      />
      <div className="space-comment-form-actions">
        <Button size="sm" variant="ghost" disabled={disabled} onClick={onCancel}>
          취소
        </Button>
        <Button
          size="sm"
          type="submit"
          icon={<Send size={13} />}
          variant="brand"
          disabled={disabled || !text.trim()}
        >
          등록
        </Button>
      </div>
    </form>
  );
}
