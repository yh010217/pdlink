import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { SpaceBlock } from '@/entities/space';
import { searchSpecs, type SpecSearchHit } from '@/entities/spec';

export type BlockCommand = {
  blockId: string;
  kind: 'slash' | 'link' | 'card';
  start: number;
  end: number;
  query: string;
};

const slashChoices = [
  { id: 'PARAGRAPH', label: '문단', query: 'text paragraph' },
  { id: 'HEADING:1', label: '제목 1', query: 'h1 heading' },
  { id: 'HEADING:2', label: '제목 2', query: 'h2 heading' },
  { id: 'HEADING:3', label: '제목 3', query: 'h3 heading' },
  { id: 'BULLET', label: '글머리표', query: 'bullet list' },
  { id: 'NUMBERED', label: '번호 목록', query: 'numbered list' },
  { id: 'CODE', label: '코드', query: 'code' },
  { id: 'spec-card', label: 'SPEC 카드', query: 'spec embed' },
];

export type CommandChoice =
  | { kind: 'slash'; id: string; label: string }
  | { kind: 'spec'; id: string; label: string; spec: SpecSearchHit };

function readCommand(block: SpaceBlock, field: HTMLTextAreaElement): BlockCommand | null {
  if (
    ['CODE', 'MARKDOWN', 'SPEC'].includes(block.type) ||
    field.selectionStart !== field.selectionEnd
  ) {
    return null;
  }

  const end = field.selectionStart;
  const before = field.value.slice(0, end);
  const after = field.value.slice(end);
  const slash = block.type === 'PARAGRAPH' && !after.trim() && /^\/([^\r\n/]*)$/.exec(before);
  if (slash) return { blockId: block.id, kind: 'slash', start: 0, end, query: slash[1].trim() };

  const mention = /(!?)\[\[([^[\]|\r\n]*)$/.exec(before);
  if (!mention || /^[^[\]\r\n]*\]\]/.test(after)) return null;
  const start = mention.index;
  if (before[start - 1] === '\\') return null;
  const kind = mention[1] ? 'card' : 'link';
  if (
    kind === 'card' &&
    (block.type !== 'PARAGRAPH' || before.slice(0, start).trim() || after.trim())
  ) {
    return null;
  }
  return { blockId: block.id, kind, start, end, query: mention[2].replace(/^spec:/i, '').trim() };
}

function sameTrigger(left: BlockCommand | null, right: BlockCommand) {
  return left?.blockId === right.blockId && left.kind === right.kind && left.start === right.start;
}

export function useSpaceBlockCommands() {
  const listId = useId();
  const [match, setMatch] = useState<BlockCommand | null>(null);
  const [selection, setSelection] = useState(0);
  const dismissed = useRef<BlockCommand | null>(null);
  const [result, setResult] = useState<{ query: string; hits?: SpecSearchHit[] }>();
  const term = match && match.kind !== 'slash' ? match.query : null;
  const searchable = term !== null && term.length <= 100;

  useEffect(() => {
    if (term === null || !searchable) return;
    const request = new AbortController();
    const timer = window.setTimeout(
      () => {
        searchSpecs(term, request.signal)
          .then((hits) => {
            if (!request.signal.aborted) setResult({ query: term, hits });
          })
          .catch(() => {
            if (!request.signal.aborted) setResult({ query: term });
          });
      },
      term ? 180 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [term, searchable]);

  const response = result?.query === term ? result : undefined;
  const query = match?.query.toLowerCase() ?? '';
  const choices: CommandChoice[] =
    match?.kind === 'slash'
      ? slashChoices
          .filter(({ label, query: keywords }) =>
            `${label} ${keywords}`.toLowerCase().includes(query),
          )
          .map(({ id, label }) => ({ kind: 'slash', id, label }))
      : (response?.hits ?? []).map((spec) => ({
          kind: 'spec',
          id: spec.specId,
          label: spec.name,
          spec,
        }));
  const selectedIndex = Math.min(selection, Math.max(0, choices.length - 1));
  const message =
    !searchable && term !== null
      ? '검색어는 100자까지 입력할 수 있습니다.'
      : term !== null && !response
        ? 'SPEC을 검색하는 중…'
        : term !== null && !response?.hits
          ? 'SPEC을 검색하지 못했습니다.'
          : '일치하는 항목이 없습니다.';

  function close() {
    setMatch(null);
  }

  function open(next: BlockCommand) {
    dismissed.current = null;
    setSelection(0);
    setMatch(next);
  }

  function sync(block: SpaceBlock, field: HTMLTextAreaElement, fromInput: boolean) {
    const next = readCommand(block, field);
    if (!next) {
      if (fromInput) dismissed.current = null;
      close();
      return;
    }
    if (sameTrigger(dismissed.current, next) || (!fromInput && !sameTrigger(match, next))) {
      close();
      return;
    }
    if (match?.query !== next.query || !sameTrigger(match, next)) setSelection(0);
    if (!sameTrigger(match, next) || match?.end !== next.end || match.query !== next.query) {
      setMatch(next);
    }
  }

  function handleKey(
    event: KeyboardEvent<HTMLTextAreaElement>,
    choose: (choice: CommandChoice) => void,
  ) {
    if (!match || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return false;
    if (event.key === 'Escape') {
      dismissed.current = match;
      close();
    } else if (choices.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setSelection((selectedIndex + direction + choices.length) % choices.length);
    } else if (choices.length && event.key === 'Enter') {
      choose(choices[selectedIndex]);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  return { match, listId, choices, selectedIndex, message, close, open, sync, handleKey };
}
