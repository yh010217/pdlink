import type { SpaceBlock, SpaceBlockType } from '@/entities/space';

const specPattern = /^SPEC-([1-9]\d{0,18})$/;
const embedPattern = /^!\[\[spec:(SPEC-[1-9]\d{0,18})(?:\|([^[\]|\r\n]{1,100}))?\]\]$/;

export function isSpaceSpecId(id: string) {
  const number = specPattern.exec(id)?.[1];
  return number != null && (number.length < 19 || number <= '9223372036854775807');
}

function uuid() {
  // getRandomValues is also available when the app is served over HTTP on the LAN.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

export function newSpaceBlock(type: SpaceBlockType = 'PARAGRAPH', text = ''): SpaceBlock {
  return { id: uuid(), type, text };
}

export function spaceBlockElementId(id: string) {
  return `space-block-${id}`;
}

export function spaceBlockListMarkers(blocks: SpaceBlock[]) {
  const markers: (string | null)[] = [];
  let number = 0;
  for (const block of blocks) {
    number = block.type === 'NUMBERED' ? (block.start ?? number + 1) : 0;
    markers.push(block.type === 'BULLET' ? '•' : block.type === 'NUMBERED' ? `${number}.` : null);
  }
  return markers;
}

export function readSpecEmbed(text: string): SpaceBlock | null {
  const match = embedPattern.exec(text.trim());
  return match && isSpaceSpecId(match[1])
    ? { ...newSpaceBlock('SPEC', match[1]), label: match[2]?.trim() || null }
    : null;
}

function isList(block: SpaceBlock) {
  return block.type === 'BULLET' || block.type === 'NUMBERED';
}

export function formatSpaceBlock(block: SpaceBlock, format: string): SpaceBlock {
  const [type, level] = format.split(':') as [SpaceBlockType, string | undefined];
  return {
    id: block.id,
    text: block.text,
    type,
    level: level ? Number(level) : undefined,
    start: type === 'NUMBERED' ? block.start : undefined,
    language: type === 'CODE' ? block.language : undefined,
  };
}

export function formatSpaceBlockOnSpace(
  block: SpaceBlock,
  prefix: string,
  rest: string,
): SpaceBlock | null {
  if (block.type !== 'PARAGRAPH') return null;
  const content = { ...block, text: rest };
  if (/^#{1,6}$/.test(prefix)) return formatSpaceBlock(content, `HEADING:${prefix.length}`);
  if (/^[*+-]$/.test(prefix)) return formatSpaceBlock(content, 'BULLET');
  const number = /^([1-9]\d{0,8})\.$/.exec(prefix);
  if (!number) return null;
  // Without an explicit start, a new "1." can continue an adjacent numbered list.
  return {
    ...formatSpaceBlock(content, 'NUMBERED'),
    start: number[1] === '1' ? undefined : Number(number[1]),
  };
}

export function spaceSpecReference({ specId, name }: { specId: string; name: string }) {
  const label = /[[\]|*_~`<>\\\r\n]/.test(name) ? '' : `|${name}`;
  return `[[spec:${specId}${label}]]`;
}

export interface BlockChange {
  insert: SpaceBlock[];
  focusId: string;
  offset: number;
}

export function splitSpaceBlock(block: SpaceBlock, before: string, after: string): BlockChange {
  const continuation = isList(block) ? block.type : 'PARAGRAPH';
  if (!before && after) {
    const first = {
      ...newSpaceBlock(continuation),
      start: isList(block) ? block.start : undefined,
    };
    return {
      insert: [first, { ...block, text: after, start: undefined }],
      focusId: block.id,
      offset: 0,
    };
  }
  if (isList(block) && !before && !after) {
    return {
      insert: [formatSpaceBlock({ ...block, text: '' }, 'PARAGRAPH')],
      focusId: block.id,
      offset: 0,
    };
  }
  const next = newSpaceBlock(continuation, after);
  return { insert: [{ ...block, text: before }, next], focusId: next.id, offset: 0 };
}

export function joinSpaceBlocks(
  previous: SpaceBlock,
  current: SpaceBlock,
  keepEmpty: boolean,
): BlockChange | null {
  if ([previous, current].some((block) => ['CODE', 'MARKDOWN', 'SPEC'].includes(block.type)))
    return null;
  if (previous.type === 'PARAGRAPH' && !previous.text && !keepEmpty) {
    return { insert: [current], focusId: current.id, offset: 0 };
  }
  return {
    insert: [{ ...previous, text: previous.text + current.text }],
    focusId: previous.id,
    offset: previous.text.length,
  };
}
