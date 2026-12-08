import { GripVertical, Redo2, Undo2 } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { parseSpaceMarkdown, type Space, type SpaceBlock } from '@/entities/space';
import { fetchSpec, type Spec } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import {
  Button,
  DropdownMenu,
  FormError,
  IconArrowDown,
  IconArrowUp,
  IconButton,
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconLink,
  IconPlus,
  IconTrash,
  MenuDivider,
  MenuItem,
  MenuInfo,
} from '@/shared/ui';
import { SpaceBlockContent } from './SpaceBlocks';
import { SpaceBlockCommandMenu } from './SpaceBlockCommandMenu';
import { SpaceSpecPicker } from './SpaceSpecPicker';
import { SpaceSpecCard } from './SpaceSpecPreview';
import { useSpaceBlockCommands, type CommandChoice } from './spaceBlockCommands';
import { copySpaceBlockLink } from './spaceBlockLink';
import {
  formatSpaceBlock,
  formatSpaceBlockOnSpace,
  isSpaceSpecId,
  joinSpaceBlocks,
  newSpaceBlock,
  readSpecEmbed,
  spaceBlockListMarkers,
  spaceSpecReference,
  splitSpaceBlock,
  type BlockChange,
} from './spaceBlockEditing';

interface Props {
  blocks: SpaceBlock[];
  onChange: (blocks: SpaceBlock[]) => void;
  disabled: boolean;
  onPending: (pending: boolean) => void;
  discussedBlockIds?: ReadonlySet<string>;
  actions: ReactNode;
  savedSpace?: Space;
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
  actions,
  savedSpace,
}: Props) {
  const [pending, setPending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [specId, setSpecId] = useState('');
  const [specError, setSpecError] = useState('');
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const commands = useSpaceBlockCommands();
  const fields = useRef(new Map<string, HTMLTextAreaElement>());
  const rows = useRef(new Map<string, HTMLDivElement>());
  const referenceTools = useRef<HTMLDetailsElement>(null);
  const selection = useRef<Selection | null>(null);
  const focus = useRef<Selection | null>(null);
  const [history, setHistory] = useState<{ past: Snapshot[]; future: Snapshot[] }>({
    past: [],
    future: [],
  });
  const lastTyping = useRef<{ id: string; time: number } | null>(null);
  const dragged = useRef<string | null>(null);
  const locked = disabled || pending;
  const savedBlockIds = new Set(savedSpace?.blocks.map(({ id }) => id));

  useLayoutEffect(() => {
    const requested = focus.current;
    if (!requested || locked) return;
    const target = fields.current.get(requested.id);
    focus.current = null;
    if (!target) {
      rows.current.get(requested.id)?.querySelector('button')?.focus();
      return;
    }
    target.focus();
    target.setSelectionRange(requested.start, requested.end);
    selection.current = {
      id: requested.id,
      start: target.selectionStart,
      end: target.selectionEnd,
    };
  }, [activeId, blocks, locked]);

  function focusBlock(next: Selection | null, isSpec = false) {
    focus.current = next;
    setActiveId(isSpec ? null : (next?.id ?? null));
  }

  function clearDrag() {
    dragged.current = null;
    setDropIndex(null);
  }

  function rememberSelection(id: string, field: HTMLTextAreaElement) {
    selection.current = { id, start: field.selectionStart, end: field.selectionEnd };
  }

  function commit(
    next: SpaceBlock[],
    nextFocus?: Selection,
    typing?: { id: string; time: number },
  ) {
    const continuesTyping =
      typing &&
      lastTyping.current?.id === typing.id &&
      typing.time - lastTyping.current.time <= 700;
    const snapshot = { blocks, selection: selection.current };
    setHistory(({ past }) => ({
      past: continuesTyping ? past : [...past.slice(1 - MAX_HISTORY), snapshot],
      future: [],
    }));
    lastTyping.current = typing ?? null;
    if (nextFocus) {
      focusBlock(
        nextFocus,
        next.some((block) => block.id === nextFocus.id && block.type === 'SPEC'),
      );
    }
    onChange(next);
  }

  function restore(redo: boolean) {
    const { past, future } = history;
    const snapshot = (redo ? future : past).at(-1);
    if (!snapshot) return;
    commands.close();
    const current = { blocks, selection: selection.current };
    setHistory(
      redo
        ? { past: [...past, current], future: future.slice(0, -1) }
        : { past: past.slice(0, -1), future: [...future, current] },
    );
    lastTyping.current = null;
    const next = snapshot.blocks.find((block) => block.id === snapshot.selection?.id);
    focusBlock(next ? snapshot.selection : null, next?.type === 'SPEC');
    onChange(snapshot.blocks);
  }

  function applyChange(index: number, remove: number, change: BlockChange) {
    commit([...blocks.slice(0, index), ...change.insert, ...blocks.slice(index + remove)], {
      id: change.focusId,
      start: change.offset,
      end: change.offset,
    });
  }

  function update(block: SpaceBlock, time?: number) {
    commit(
      blocks.map((item) => (item.id === block.id ? block : item)),
      undefined,
      time === undefined ? undefined : { id: block.id, time },
    );
  }

  function addBlock(index: number) {
    const block = newSpaceBlock();
    applyChange(index, 0, { insert: [block], focusId: block.id, offset: 0 });
  }

  function formatBlock(index: number, format: string) {
    const block = formatSpaceBlock(blocks[index], format);
    const offset = Math.min(
      selection.current?.id === block.id ? selection.current.end : block.text.length,
      block.text.length,
    );
    applyChange(index, 1, { insert: [block], focusId: block.id, offset });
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

  function chooseCommand(index: number, choice: CommandChoice) {
    const block = blocks[index];
    const command = commands.match;
    if (!command || command.blockId !== block.id || locked) return;
    commands.close();
    const before = block.text.slice(0, command.start);
    const rest = block.text.slice(command.end);

    if (choice.kind === 'slash') {
      if (choice.id === 'spec-card') {
        const text = '![[';
        applyChange(index, 1, {
          insert: [{ ...block, text: text + rest }],
          focusId: block.id,
          offset: text.length,
        });
        commands.open({ blockId: block.id, kind: 'card', start: 0, end: text.length, query: '' });
      } else {
        const updated = formatSpaceBlock({ ...block, text: rest }, choice.id);
        applyChange(index, 1, { insert: [updated], focusId: updated.id, offset: 0 });
      }
    } else if (command.kind === 'card') {
      const card = newSpaceBlock('SPEC', choice.spec.specId);
      const next = newSpaceBlock();
      applyChange(index, 1, { insert: [card, next], focusId: next.id, offset: 0 });
    } else {
      const text = before + spaceSpecReference(choice.spec);
      applyChange(index, 1, {
        insert: [{ ...block, text: text + rest }],
        focusId: block.id,
        offset: text.length,
      });
    }
  }

  function onBlockKey(event: KeyboardEvent<HTMLTextAreaElement>, index: number) {
    if (event.nativeEvent.isComposing) return;
    const block = blocks[index];
    if (block.type === 'CODE' || block.type === 'MARKDOWN') return;
    if (
      commands.match?.blockId === block.id &&
      commands.handleKey(event, (choice) => chooseCommand(index, choice))
    )
      return;
    const field = event.currentTarget;
    const before = field.value.slice(0, field.selectionStart);
    const after = field.value.slice(field.selectionEnd);
    if (
      event.key === ' ' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      field.selectionStart === field.selectionEnd
    ) {
      const formatted = formatSpaceBlockOnSpace(block, before, after);
      if (formatted) {
        event.preventDefault();
        commands.close();
        rememberSelection(block.id, field);
        applyChange(index, 1, { insert: [formatted], focusId: block.id, offset: 0 });
        return;
      }
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      commands.close();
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
        commands.close();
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
    commands.close();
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
      focusBlock(selection.current);
    } finally {
      setPending(false);
      onPending(false);
    }
  }

  function insertSpecs(specs: Pick<Spec, 'specId' | 'name'>[], card: boolean) {
    if (referenceTools.current) referenceTools.current.open = false;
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

    const links = specs.map(spaceSpecReference).join(' ');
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
      setSpecError('올바른 SPEC ID를 입력하세요.');
      return;
    }
    setSpecError('');
    setPending(true);
    onPending(true);
    try {
      const spec = await fetchSpec(id);
      if (spec.deleted) {
        setSpecError('삭제된 SPEC입니다.');
        return;
      }
      insertSpecs([spec], card);
      setSpecId('');
    } catch (err) {
      setSpecError(errorMessage(err));
    } finally {
      setPending(false);
      onPending(false);
    }
  }

  const markers = spaceBlockListMarkers(blocks);

  return (
    <fieldset
      className="space-block-editor"
      aria-label="본문"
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
      <p className="space-preview-hint muted">
        Enter는 새 블록, Shift+Enter는 줄바꿈입니다. 빈 문단에서 /로 유형을 고르거나 [[로 SPEC을
        찾을 수 있습니다.
      </p>
      <div className="space-review-toolbar space-editor-toolbar">
        <div className="space-editor-tools">
          <Button
            size="sm"
            variant="ghost"
            icon={<Undo2 size={15} aria-hidden />}
            className="space-history-button"
            aria-label="실행 취소"
            title="실행 취소"
            disabled={!history.past.length}
            onClick={() => restore(false)}
          >
            <span className="space-history-label">실행 취소</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Redo2 size={15} aria-hidden />}
            className="space-history-button"
            aria-label="다시 실행"
            title="다시 실행"
            disabled={!history.future.length}
            onClick={() => restore(true)}
          >
            <span className="space-history-label">다시 실행</span>
          </Button>
          <details
            className="space-reference-tools"
            ref={referenceTools}
            onBlur={(event) => {
              if (!picking && !locked && !event.currentTarget.contains(event.relatedTarget)) {
                event.currentTarget.open = false;
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }
            }}
          >
            <summary className="btn btn--ghost btn--small btn--has-icon">
              <IconLink size={15} /> SPEC 삽입 <IconChevronDown size={14} />
            </summary>
            <div className="space-reference-insert">
              <Button size="sm" aria-haspopup="dialog" onClick={() => setPicking(true)}>
                기획서에서 SPEC 선택
              </Button>
              <label className="form-field">
                <span>SPEC ID</span>
                <input
                  placeholder="SPEC-12"
                  aria-invalid={Boolean(specError)}
                  value={specId}
                  onChange={(event) => {
                    setSpecId(event.target.value);
                    setSpecError('');
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      void insertSpecById(false);
                    }
                  }}
                />
              </label>
              <div className="space-block-toolbar">
                <Button size="sm" onClick={() => void insertSpecById(false)}>
                  링크로 삽입
                </Button>
                <Button size="sm" onClick={() => void insertSpecById(true)}>
                  카드로 삽입
                </Button>
              </div>
              {specError && <FormError message={specError} />}
            </div>
          </details>
        </div>
        <div className="space-editor-tools">{actions}</div>
      </div>
      {pending && (
        <p className="muted small" role="status">
          처리 중…
        </p>
      )}
      {picking && (
        <SpaceSpecPicker
          onClose={() => setPicking(false)}
          onInsert={(specs, card) => {
            setPicking(false);
            setSpecError('');
            insertSpecs(specs, card);
          }}
        />
      )}
      {error && <FormError message={error} />}
      <div className="space-body space-editor-blocks">
        {blocks.map((block, index) => {
          const marker = markers[index];
          const format = block.type === 'HEADING' ? `HEADING:${block.level ?? 2}` : block.type;
          const isActive = activeId === block.id;
          const isSource = block.type === 'CODE' || block.type === 'MARKDOWN';
          const heading = block.type === 'HEADING' ? (block.level ?? 2) : undefined;
          const showCommands = isActive && commands.match?.blockId === block.id;

          return (
            <div
              className="space-editor-block"
              data-block-type={block.type}
              data-list-item={marker !== null ? block.type : undefined}
              data-drop-before={dropIndex === index || undefined}
              data-drop-after={
                (index === blocks.length - 1 && dropIndex === blocks.length) || undefined
              }
              key={block.id}
              ref={(row) => {
                if (row) rows.current.set(block.id, row);
                else rows.current.delete(block.id);
              }}
              onDragOver={(event) => {
                if (!dragged.current || locked) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                const rect = event.currentTarget.getBoundingClientRect();
                const insertion = event.clientY < rect.top + rect.height / 2 ? index : index + 1;
                const from = blocks.findIndex((item) => item.id === dragged.current);
                setDropIndex(insertion === from || insertion === from + 1 ? null : insertion);
              }}
              onDrop={(event) => {
                if (!dragged.current || locked) return;
                event.preventDefault();
                const from = blocks.findIndex((item) => item.id === dragged.current);
                if (dropIndex !== null) move(from, dropIndex > from ? dropIndex - 1 : dropIndex);
                clearDrag();
              }}
            >
              <div className="space-block-controls">
                <IconButton
                  aria-label={`${index + 1}번 블록 아래에 추가`}
                  title="아래에 블록 추가"
                  onClick={() => addBlock(index + 1)}
                >
                  <IconPlus size={16} />
                </IconButton>
                <DropdownMenu
                  label={`${index + 1}번 블록 메뉴 (끌어서 이동)`}
                  icon={<GripVertical size={16} aria-hidden />}
                  align="start"
                  trigger={{
                    draggable: !locked,
                    onDragStart: (event) => {
                      dragged.current = block.id;
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('application/x-devpbara-block', block.id);
                      const row = event.currentTarget.closest('.space-editor-block');
                      if (row) event.dataTransfer.setDragImage(row, 16, 12);
                    },
                    onDragEnd: clearDrag,
                  }}
                >
                  {index > 0 && (
                    <MenuItem
                      icon={<IconArrowUp size={15} />}
                      onSelect={() => move(index, index - 1)}
                    >
                      위로 이동
                    </MenuItem>
                  )}
                  {index < blocks.length - 1 && (
                    <MenuItem
                      icon={<IconArrowDown size={15} />}
                      onSelect={() => move(index, index + 1)}
                    >
                      아래로 이동
                    </MenuItem>
                  )}
                  <MenuItem icon={<IconCopy size={15} />} onSelect={() => duplicate(index)}>
                    복제
                  </MenuItem>
                  {savedSpace && savedBlockIds.has(block.id) && (
                    <MenuItem
                      icon={<IconLink size={15} />}
                      onSelect={() => void copySpaceBlockLink(savedSpace.id, block.id)}
                    >
                      블록 링크 복사
                    </MenuItem>
                  )}
                  <MenuItem
                    icon={<IconTrash size={15} />}
                    danger
                    onSelect={() => deleteBlock(index)}
                  >
                    삭제
                  </MenuItem>
                  {block.type !== 'SPEC' && (
                    <>
                      <MenuDivider />
                      <MenuInfo>블록 유형</MenuInfo>
                      {formats.map(([value, label]) => (
                        <MenuItem
                          key={value}
                          icon={format === value ? <IconCheck size={15} /> : undefined}
                          onSelect={() => formatBlock(index, value)}
                        >
                          {label}
                        </MenuItem>
                      ))}
                    </>
                  )}
                </DropdownMenu>
              </div>
              {marker && (
                <span className="space-editor-list-marker" aria-hidden="true">
                  {marker}
                </span>
              )}
              {block.type === 'SPEC' ? (
                <SpecBlockEditor
                  block={block}
                  update={update}
                  replace={(replacement) =>
                    commit(blocks.map((item) => (item.id === block.id ? replacement : item)))
                  }
                />
              ) : isActive ? (
                <div
                  className="space-editor-field"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      commands.close();
                      setActiveId((active) => (active === block.id ? null : active));
                    }
                  }}
                >
                  {block.type === 'CODE' && (
                    <input
                      aria-label={`${index + 1}번 코드 언어`}
                      placeholder="언어 (선택)"
                      value={block.language ?? ''}
                      maxLength={100}
                      onChange={(event) =>
                        update({ ...block, language: event.target.value }, event.timeStamp)
                      }
                    />
                  )}
                  <textarea
                    aria-label={`${index + 1}번 블록 본문`}
                    aria-autocomplete={showCommands ? 'list' : undefined}
                    aria-controls={showCommands ? commands.listId : undefined}
                    aria-activedescendant={
                      showCommands && commands.choices.length
                        ? `${commands.listId}-${commands.selectedIndex}`
                        : undefined
                    }
                    data-block-id={block.id}
                    data-heading={heading}
                    className={isSource ? 'space-block-source' : undefined}
                    ref={(field) => {
                      if (field) fields.current.set(block.id, field);
                      else fields.current.delete(block.id);
                    }}
                    rows={Math.max(1, Math.min(12, block.text.split('\n').length))}
                    maxLength={50_000}
                    placeholder="본문을 입력하세요"
                    value={block.text}
                    onFocus={(event) => rememberSelection(block.id, event.currentTarget)}
                    onSelect={(event) => {
                      rememberSelection(block.id, event.currentTarget);
                      commands.sync(block, event.currentTarget, false);
                    }}
                    onChange={(event) => {
                      update({ ...block, text: event.target.value }, event.timeStamp);
                      commands.sync(block, event.currentTarget, true);
                    }}
                    onKeyDown={(event) => onBlockKey(event, index)}
                    onPaste={(event) => void onBlockPaste(event, index)}
                  />
                  {showCommands && (
                    <SpaceBlockCommandMenu
                      menu={commands}
                      onChoose={(choice) => chooseCommand(index, choice)}
                    />
                  )}
                </div>
              ) : (
                <div className="space-editor-preview">
                  <div inert>
                    {block.text ? (
                      <SpaceBlockContent block={block} />
                    ) : (
                      <span className="muted">본문을 입력하세요</span>
                    )}
                  </div>
                  <button
                    className="space-edit-block-target"
                    type="button"
                    aria-label={`${index + 1}번 블록 편집: ${block.text.slice(0, 80) || '빈 블록'}`}
                    onClick={() => {
                      const offset = block.text.length;
                      focusBlock({ id: block.id, start: offset, end: offset });
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
        <Button
          size="sm"
          variant="ghost"
          className="space-add-last"
          icon={<IconPlus size={16} />}
          onClick={() => addBlock(blocks.length)}
        >
          블록 추가
        </Button>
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
  update: (block: SpaceBlock, time?: number) => void;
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
      <details className="space-spec-settings">
        <summary>카드 설정</summary>
        <div className="space-block-toolbar">
          <input
            aria-label="카드 표시 이름"
            placeholder="표시 이름 (선택)"
            maxLength={100}
            value={block.label ?? ''}
            onChange={(event) =>
              update(
                { ...block, label: event.target.value.replace(/[[\]|]/g, '') },
                event.timeStamp,
              )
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
      </details>
    </>
  );
}
