import { memo, type ReactNode } from 'react';
import type { SpaceBlock } from '@/entities/space';
import { spaceBlockElementId } from './spaceBlockEditing';
import { SpaceMarkdown } from './SpaceMarkdown';
import { SpaceSpecCard } from './SpaceSpecPreview';

interface SpaceBlocksProps {
  blocks: SpaceBlock[];
  embedSpecUrl?: (specId: string) => string;
  renderDiscussion?: (block: SpaceBlock) => ReactNode;
  activeBlockId?: string | null;
}

export function SpaceBlocks({
  blocks,
  embedSpecUrl,
  renderDiscussion,
  activeBlockId,
}: SpaceBlocksProps) {
  const groups: SpaceBlock[][] = [];
  for (const block of blocks) {
    const previous = groups.at(-1);
    const list = block.type === 'BULLET' || block.type === 'NUMBERED';
    if (list && previous?.[0].type === block.type && block.start == null) {
      previous.push(block);
    } else {
      groups.push([block]);
    }
  }

  function blockElement(block: SpaceBlock) {
    const Element = block.type === 'BULLET' || block.type === 'NUMBERED' ? 'li' : 'div';
    return (
      <Element
        key={block.id}
        data-block-type={block.type}
        id={spaceBlockElementId(block.id)}
        tabIndex={-1}
        className={`space-block${activeBlockId === block.id ? ' space-block--active' : ''}`}
      >
        <SpaceBlockContent block={block} embedSpecUrl={embedSpecUrl} />
        {renderDiscussion?.(block)}
      </Element>
    );
  }

  return (
    <article className={`space-body${renderDiscussion ? ' space-body--discussable' : ''}`}>
      {groups.map((group) => {
        const first = group[0];
        if (first.type === 'BULLET') return <ul key={first.id}>{group.map(blockElement)}</ul>;
        if (first.type === 'NUMBERED') {
          return (
            <ol key={first.id} start={first.start ?? undefined}>
              {group.map(blockElement)}
            </ol>
          );
        }
        return blockElement(first);
      })}
      {!groups.length && <p className="muted">아직 본문이 없습니다.</p>}
    </article>
  );
}

export const SpaceBlockContent = memo(function SpaceBlockContent({
  block,
  embedSpecUrl,
}: {
  block: SpaceBlock;
  embedSpecUrl?: (id: string) => string;
}) {
  if (block.type === 'SPEC') {
    return (
      <SpaceSpecCard
        key={block.text}
        specId={block.text}
        label={block.label}
        to={embedSpecUrl?.(block.text)}
      />
    );
  }
  if (block.type === 'CODE') {
    return (
      <pre>
        <code>{block.text}</code>
      </pre>
    );
  }
  if (block.type === 'MARKDOWN') {
    return <SpaceMarkdown body={block.text} embedSpecUrl={embedSpecUrl} />;
  }

  const content = <SpaceMarkdown inline body={block.text} embedSpecUrl={embedSpecUrl} />;
  if (block.type === 'HEADING') {
    const Heading = (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const)[(block.level ?? 2) - 1] ?? 'h2';
    return <Heading>{content}</Heading>;
  }
  return block.type === 'PARAGRAPH' ? <p>{content}</p> : content;
});
