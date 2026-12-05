import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type { Space } from '@/entities/space';
import { isSpaceSpecId } from './spaceBlockEditing';

type MarkdownNode = {
  type: string;
  value?: string;
  url?: string;
  identifier?: string;
  children?: MarkdownNode[];
};
const inlinePrefix = '\uE000';

export function spaceMarkdownSource(body: string, inline: boolean) {
  // A prefix keeps hard breaks in the same paragraph so inline formatting can span them.
  return inline
    ? body
        .split('\n')
        .map((line) => `${inlinePrefix} ${line}`)
        .join('  \n')
    : body;
}

export function inlineParagraph() {
  return (node: MarkdownNode) => {
    function removePrefixes(child: MarkdownNode) {
      if (child.value?.includes(inlinePrefix)) {
        child.value = child.value.replaceAll(`${inlinePrefix} `, '').replaceAll(inlinePrefix, '');
      }
      child.children?.forEach(removePrefixes);
    }
    removePrefixes(node);
  };
}

/** 실제 텍스트 노드만 바꿔 코드 블록·인라인 코드·기존 링크를 유지한다. */
export function specMentions() {
  return (node: MarkdownNode) => {
    function visit(parent: MarkdownNode) {
      if (parent.type === 'link' || parent.type === 'linkReference' || !parent.children) return;
      parent.children = parent.children.flatMap((child): MarkdownNode[] => {
        if (child.type !== 'text' || !child.value) {
          visit(child);
          return [child];
        }
        const parts: MarkdownNode[] = [];
        let end = 0;
        for (const match of child.value.matchAll(
          /(?<!!)\[\[spec:(SPEC-[1-9]\d{0,18})(?:\|([^[\]|\r\n]+))?\]\]/g,
        )) {
          const [reference, specId, label] = match;
          if (match.index > end)
            parts.push({ type: 'text', value: child.value.slice(end, match.index) });
          parts.push({
            type: 'link',
            url: `/view/${specId}`,
            children: [{ type: 'text', value: label?.trim() || specId }],
          });
          end = match.index + reference.length;
        }
        if (!parts.length) return [child];
        if (end < child.value.length) parts.push({ type: 'text', value: child.value.slice(end) });
        return parts;
      });
    }
    visit(node);
  };
}

export function specIdFromHref(href?: string) {
  return /^\/view\/(SPEC-\d+)$/.exec(href ?? '')?.[1];
}

const parser = unified().use(remarkParse).freeze();

export function spaceLinkedSpecIds(space: Pick<Space, 'blocks' | 'roles'>): string[] {
  const ids = new Set<string>();
  for (const block of space.blocks) {
    if (block.type === 'SPEC') {
      ids.add(block.text);
      continue;
    }
    if (block.type === 'CODE' || !block.text) continue;

    const inline = block.type !== 'MARKDOWN';
    const tree = parser.parse(spaceMarkdownSource(block.text, inline));
    if (inline) inlineParagraph()(tree);
    specMentions()(tree);

    const definitions = new Map<string, string | undefined>();
    const references: Array<{ href?: string; identifier?: string }> = [];
    function collect(node: MarkdownNode) {
      if (node.type === 'definition' && node.identifier && !definitions.has(node.identifier)) {
        definitions.set(node.identifier, node.url);
      }
      if (node.type === 'link') references.push({ href: node.url });
      if (node.type === 'linkReference') references.push({ identifier: node.identifier });
      node.children?.forEach(collect);
    }
    collect(tree);
    for (const { href, identifier } of references) {
      const specId = specIdFromHref(identifier ? definitions.get(identifier) : href);
      if (specId && isSpaceSpecId(specId)) ids.add(specId);
    }
  }
  for (const { specId } of space.roles) ids.add(specId);
  return [...ids];
}
