import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { parseSpaceMarkdown, type SpaceBlock } from '@/entities/space';
import { fetchSpec, type Spec } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { Button, FormError } from '@/shared/ui';
import { SpaceSpecPicker } from './SpaceSpecPicker';
import { SpaceSpecCard } from './SpaceSpecPreview';
import {
  formatSpaceBlock,
  isSpaceSpecId,
  joinSpaceBlocks,
  newSpaceBlock,
  readSpecEmbed,
  splitSpaceBlock,
  type BlockChange,
} from './spaceBlockEditing';

interface Props {
  blocks: SpaceBlock[];
  onChange: (blocks: SpaceBlock[]) => void;
  disabled: boolean;
  onPending: (pending: boolean) => void;
  discussedBlockIds?: ReadonlySet<string>;
}

interface Selection {
  id: string;
  start: number;
  end: number;
}

interface Snapshot {
  blocks: SpaceBlock[];
  selection: Selection | null;
}

const MAX_HISTORY = 60;
const formats = [
  ['PARAGRAPH', '문단'],
  ...[1, 2, 3, 4, 5, 6].map((level) => [`HEADING:${level}`, `제목 ${level}`]),
  ['BULLET', '글머리표'],
  ['NUMBERED', '번호 목록'],
  ['CODE', '코드'],
  ['MARKDOWN', 'Markdown'],
];

export function SpaceBlockEditor({
  blocks,
  onChange,
  disabled,
  onPending,
  discussedBlockIds,
}: Props) {
  const [pending, setPending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [specId, setSpecId] = useState('');
  const [error, setError] = useState('');
  const fields = useRef(new Map<string, HTMLTextAreaElement>());
  const selection = useRef<Selection | null>(null);
  const focus = useRef<Selection | null>(null);
  const [history, setHistory] = useState<{ past: Snapshot[]; future: Snapshot[] }>({
    past: [],
    future: [],
  });
  const lastTyping = useRef<{ id: string; time: number } | null>(null);
  const dragged = useRef<string | null>(null);
  const locked = disabled || pending;

  useEffect(() => {
    if (!focus.current || locked) return;
    const target = fields.current.get(focus.current.id);
    if (!target) return;
    const { start, end } = focus.current;
    focus.current = null;
    target.focus();
    target.setSelectionRange(start, end);
    rememberSelection(target.dataset.blockId!, target);
  }, [blocks, locked]);

  function rememberSelection(id: string, field: HTMLTextAreaElement) {
    selection.current = { id, start: field.selectionStart, end: field.selectionEnd };
  }

  function commit(next: SpaceBlock[], nextFocus?: Selection, typingId?: string) {
    const now = Date.now();
    const continuesTyping =
      typingId && lastTyping.current?.id === typingId && now - lastTyping.current.time <= 700;
    const snapshot = { blocks, selection: selection.current };
    setHistory(({ past }) => ({
      past: continuesTyping ? past : [...past.slice(1 - MAX_HISTORY), snapshot],
      future: [],
    }));
    lastTyping.current = typingId ? { id: typingId, time: now } : null;
    if (nextFocus) focus.current = nextFocus;
    onChange(next);
  }

  function restore(redo: boolean) {
    const { past, future } = history;
    const snapshot = (redo ? future : past).at(-1);
    if (!snapshot) return;
    const current = { blocks, selection: selection.current };
    setHistory(
      redo
        ? { past: [...past, current], future: future.slice(0, -1) }
        : { past: past.slice(0, -1), future: [...future, current] },
    );
    lastTyping.current = null;
    focus.current = snapshot.selection;
    onChange(snapshot.blocks);
  }

  function applyChange(index: number, remove: number, change: BlockChange) {
    commit([...blocks.slice(0, index), ...change.insert, ...blocks.slice(index + remove)], {
      id: change.focusId,
      start: change.offset,
      end: change.offset,
    });
  }

  function update(block: SpaceBlock, typing = false) {
    commit(
      blocks.map((item) => (item.id === block.id ? block : item)),
      undefined,
      typing ? block.id : undefined,
    );
  }

  function addBlock() {
    const block = newSpaceBlock();
    applyChange(blocks.length, 0, { insert: [block], focusId: block.id, offset: 0 });
  }

  function deleteBlock(index: number) {
    const next = blocks.filter((_, position) => position !== index);
    if (!next.length) next.push(newSpaceBlock());
    const neighbor = next[index] ?? next.at(-1)!;
    commit(next, { id: neighbor.id, start: 0, end: 0 });
  }

  function duplicate(index: number) {
    const original = blocks[index];
    const copy = { ...original, id: newSpaceBlock().id, start: undefined };
    applyChange(index + 1, 0, { insert: [copy], focusId: copy.id, offset: 0 });
  }

  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks];
    const [block] = next.splice(from, 1);
    next.splice(to, 0, block);
    commit(next);
  }

  function onBlockKey(event: KeyboardEvent<HTMLTextAreaElement>, index: number) {
    if (event.nativeEvent.isComposing) return;
    const block = blocks[index];
    if (block.type === 'CODE' || block.type === 'MARKDOWN') return;
    const field = event.currentTarget;
    const before = field.value.slice(0, field.selectionStart);
    const after = field.value.slice(field.selectionEnd);
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      rememberSelection(block.id, field);
      const card = block.type === 'PARAGRAPH' ? readSpecEmbed(field.value) : null;
      if (card) {
        const next = newSpaceBlock();
        applyChange(index, 1, { insert: [card, next], focusId: next.id, offset: 0 });
      } else {
        applyChange(index, 1, splitSpaceBlock(block, before, after));
      }
    } else if (event.key === 'Backspace' && index > 0 && field.selectionEnd === 0) {
      const previous = blocks[index - 1];
      const change = joinSpaceBlocks(previous, block, discussedBlockIds?.has(previous.id) ?? true);
      if (change) {
        event.preventDefault();
        rememberSelection(block.id, field);
        applyChange(index - 1, 2, change);
      }
    }
  }

  async function onBlockPaste(event: ClipboardEvent<HTMLTextAreaElement>, index: number) {
    const original = blocks[index];
    if (original.type === 'CODE' || original.type === 'MARKDOWN') return;
    const markdown = event.clipboardData.getData('text/plain');
    if (!/[\r\n]/.test(markdown) && !readSpecEmbed(markdown)) return;
    event.preventDefault();
    const field = event.currentTarget;
    rememberSelection(original.id, field);
    const before = field.value.slice(0, field.selectionStart);
    const after = field.value.slice(field.selectionEnd);
    setError('');
    setPending(true);
    onPending(true);
    try {
      const pasted = await parseSpaceMarkdown(markdown);
      if (pasted.length === 1 && pasted[0].type === 'PARAGRAPH') {
        const text = before + pasted[0].text;
        applyChange(index, 1, {
          insert: [{ ...original, text: text + after }],
          focusId: original.id,
          offset: text.length,
        });
      } else if (pasted.length) {
        const insert = [...pasted];
        if (before) insert.unshift({ ...original, text: before });
        if (after)
          insert.push(before ? newSpaceBlock('PARAGRAPH', after) : { ...original, text: after });
        const last = insert.at(-1)!;
        const next = last.type === 'SPEC' ? newSpaceBlock() : last;
        if (next !== last) insert.push(next);
        applyChange(index, 1, { insert, focusId: next.id, offset: after ? 0 : next.text.length });
      } else {
        applyChange(index, 1, {
          insert: [{ ...original, text: before + '\n' + after }],
          focusId: original.id,
          offset: before.length + 1,
        });
      }
    } catch (err) {
      setError(errorMessage(err));
      focus.current = selection.current;
    } finally {
      setPending(false);
      onPending(false);
    }
  }

  function insertSpecs(specs: Pick<Spec, 'specId' | 'name'>[], card: boolean) {
    const last = blocks.at(-1);
    const selected =
      selection.current ??
      (last?.type === 'PARAGRAPH' && !last.text ? { id: last.id, start: 0, end: 0 } : null);
    const index = blocks.findIndex((block) => block.id === selected?.id);
    const current = blocks[index];
    if (card) {
      const next = newSpaceBlock();
      const replaceEmpty =
        current?.type === 'PARAGRAPH' &&
        !current.text &&
        discussedBlockIds?.has(current.id) === false;
      const position = replaceEmpty ? index : index >= 0 ? index + 1 : blocks.length;
      applyChange(position, replaceEmpty ? 1 : 0, {
        insert: [...specs.map(({ specId: id }) => newSpaceBlock('SPEC', id)), next],
        focusId: next.id,
        offset: 0,
      });
      return;
    }

    const links = specs
      .map(({ specId: id, name }) => {
        const label = /[[\]|*_~`<>\\\r\n]/.test(name) ? '' : `|${name}`;
        return `[[spec:${id}${label}]]`;
      })
      .join(' ');
    if (current && selected && !['SPEC', 'CODE', 'MARKDOWN'].includes(current.type)) {
      const text = current.text.slice(0, selected.start) + links;
      applyChange(index, 1, {
        insert: [{ ...current, text: text + current.text.slice(selected.end) }],
        focusId: current.id,
        offset: text.length,
      });
    } else {
      const block = newSpaceBlock('PARAGRAPH', links);
      applyChange(blocks.length, 0, {
        insert: [block],
        focusId: block.id,
        offset: block.text.length,
      });
    }
  }

  async function insertSpecById(card: boolean) {
    if (locked) return;
    const id = specId.trim();
    if (!isSpaceSpecId(id)) {
      setError('올바른 SPEC ID를 입력하세요.');
      return;
    }
    setError('');
    setPending(true);
    onPending(true);
    try {
      const spec = await fetchSpec(id);
      if (spec.deleted) {
        setError('삭제된 SPEC입니다.');
        return;
      }
      insertSpecs([spec], card);
      setSpecId('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
      onPending(false);
    }
  }

  return (
    <fieldset
      className="space-block-editor"
      disabled={locked}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey)
          return;
        const key = event.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        if (!(event.target instanceof HTMLTextAreaElement) || !event.target.dataset.blockId) return;
        event.preventDefault();
        restore(key === 'y' || event.shiftKey);
      }}
    >
      <legend>본문</legend>
      <p className="muted small space-editor-help">
        Enter는 새 블록, Shift+Enter는 블록 안 줄바꿈입니다. <code>![[spec:SPEC-12]]</code>를 독립된
        블록에 입력하고 Enter를 누르면 카드가 됩니다.
      </p>
      <div className="space-block-toolbar">
        <Button size="sm" onClick={addBlock}>
          블록 추가
        </Button>
        <Button size="sm" disabled={!history.past.length} onClick={() => restore(false)}>
          실행 취소
        </Button>
        <Button size="sm" disabled={!history.future.length} onClick={() => restore(true)}>
          다시 실행
        </Button>
      </div>
      <div className="space-reference-insert">
        <Button size="sm" aria-haspopup="dialog" onClick={() => setPicking(true)}>
          기획서에서 SPEC 선택
        </Button>
        <input
          aria-label="삽입할 SPEC ID"
          placeholder="SPEC-12"
          value={specId}
          onChange={(event) => setSpecId(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void insertSpecById(false);
            }
          }}
        />
        <Button size="sm" onClick={() => void insertSpecById(false)}>
          링크로 삽입
        </Button>
        <Button size="sm" onClick={() => void insertSpecById(true)}>
          카드로 삽입
        </Button>
        {pending && (
          <small className="muted" role="status">
            처리 중…
          </small>
        )}
      </div>
      {picking && (
        <SpaceSpecPicker
          onClose={() => setPicking(false)}
          onInsert={(specs, card) => {
            setPicking(false);
            setError('');
            insertSpecs(specs, card);
          }}
        />
      )}
      {error && <FormError message={error} />}
      <div className="space-editor-blocks">
        {blocks.map((block, index) => (
          <div
            className="space-editor-block"
            key={block.id}
            onDragOver={(event) => {
              if (dragged.current && !locked) {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
              }
            }}
            onDrop={(event) => {
              if (!dragged.current || locked) return;
              event.preventDefault();
              move(
                blocks.findIndex((item) => item.id === dragged.current),
                index,
              );
              dragged.current = null;
            }}
          >
            <div className="space-block-toolbar">
              <button
                type="button"
                draggable={!locked}
                className="space-block-drag"
                aria-label={`${index + 1}번 블록 드래그로 이동`}
                title="드래그로 이동"
                onDragStart={(event) => {
                  dragged.current = block.id;
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('application/x-devpbara-block', block.id);
                }}
                onDragEnd={() => {
                  dragged.current = null;
                }}
              >
                ⋮⋮
              </button>
              {block.type === 'SPEC' ? (
                <strong className="small">SPEC 카드</strong>
              ) : (
                <select
                  aria-label={`${index + 1}번 블록 유형`}
                  value={block.type === 'HEADING' ? `HEADING:${block.level}` : block.type}
                  onChange={(event) => update(formatSpaceBlock(block, event.target.value))}
                >
                  {formats.map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              <Button size="sm" disabled={index === 0} onClick={() => move(index, index - 1)}>
                위로
              </Button>
              <Button
                size="sm"
                disabled={index === blocks.length - 1}
                onClick={() => move(index, index + 1)}
              >
                아래로
              </Button>
              <Button size="sm" onClick={() => duplicate(index)}>
                복제
              </Button>
              <Button size="sm" onClick={() => deleteBlock(index)}>
                삭제
              </Button>
            </div>
            {block.type === 'SPEC' ? (
              <SpecBlockEditor
                block={block}
                update={update}
                replace={(replacement) =>
                  commit(blocks.map((item) => (item.id === block.id ? replacement : item)))
                }
              />
            ) : (
              <>
                {block.type === 'CODE' && (
                  <input
                    aria-label={`${index + 1}번 코드 언어`}
                    placeholder="언어 (선택)"
                    value={block.language ?? ''}
                    maxLength={100}
                    onChange={(event) => update({ ...block, language: event.target.value }, true)}
                  />
                )}
                <textarea
                  aria-label={`${index + 1}번 블록 본문`}
                  data-block-id={block.id}
                  className={
                    block.type === 'CODE' || block.type === 'MARKDOWN'
                      ? 'space-block-source'
                      : undefined
                  }
                  ref={(field) => {
                    if (field) fields.current.set(block.id, field);
                    else fields.current.delete(block.id);
                  }}
                  rows={Math.max(1, Math.min(12, block.text.split('\n').length))}
                  maxLength={50_000}
                  placeholder={block.type === 'PARAGRAPH' ? '본문을 입력하세요.' : undefined}
                  value={block.text}
                  onFocus={(event) => rememberSelection(block.id, event.currentTarget)}
                  onSelect={(event) => rememberSelection(block.id, event.currentTarget)}
                  onChange={(event) => update({ ...block, text: event.target.value }, true)}
                  onKeyDown={(event) => onBlockKey(event, index)}
                  onPaste={(event) => void onBlockPaste(event, index)}
                />
              </>
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function SpecBlockEditor({
  block,
  update,
  replace,
}: {
  block: SpaceBlock;
  update: (block: SpaceBlock, typing?: boolean) => void;
  replace: (block: SpaceBlock) => void;
}) {
  const [target, setTarget] = useState(block.text);
  const specId = target.trim();
  const canReplace = isSpaceSpecId(specId) && specId !== block.text;

  function replaceTarget() {
    if (canReplace) replace(newSpaceBlock('SPEC', specId));
  }

  return (
    <>
      <SpaceSpecCard key={block.text} specId={block.text} label={block.label} />
      <div className="space-block-toolbar">
        <input
          aria-label="카드 표시 이름"
          placeholder="표시 이름 (선택)"
          maxLength={100}
          value={block.label ?? ''}
          onChange={(event) =>
            update({ ...block, label: event.target.value.replace(/[[\]|]/g, '') }, true)
          }
        />
        <input
          aria-label="교체할 SPEC ID"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              replaceTarget();
            }
          }}
        />
        <Button size="sm" disabled={!canReplace} onClick={replaceTarget}>
          SPEC 교체
        </Button>
      </div>
    </>
  );
}
