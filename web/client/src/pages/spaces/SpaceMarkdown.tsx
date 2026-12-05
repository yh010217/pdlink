import Markdown from 'react-markdown';
import { SpaceSpecLink } from './SpaceSpecPreview';

type MarkdownNode = { type: string; value?: string; url?: string; children?: MarkdownNode[] };
const inlinePrefix = '\uE000';

function inlineParagraph() {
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
function specMentions() {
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

export function SpaceMarkdown({
  body,
  embedSpecUrl,
  inline = false,
}: {
  body: string;
  embedSpecUrl?: (specId: string) => string;
  inline?: boolean;
}) {
  // A prefix keeps every line in the same Markdown paragraph. Strip it after parsing
  // so inline formatting can span the explicit hard breaks in the block.
  const source = inline
    ? body
        .split('\n')
        .map((line) => `${inlinePrefix} ${line}`)
        .join('  \n')
    : body;
  return <MarkdownContent body={source} embedSpecUrl={embedSpecUrl} inline={inline} />;
}

function MarkdownContent({
  body,
  embedSpecUrl,
  inline = false,
}: {
  body: string;
  embedSpecUrl?: (specId: string) => string;
  inline?: boolean;
}) {
  return (
    <Markdown
      skipHtml
      remarkPlugins={inline ? [inlineParagraph, specMentions] : [specMentions]}
      components={{
        p: inline ? ({ children }) => <>{children}</> : undefined,
        a: ({ href, children, title }) => {
          const specId = /^\/view\/(SPEC-\d+)$/.exec(href ?? '')?.[1];
          if (specId) {
            return (
              <SpaceSpecLink
                specId={specId}
                to={embedSpecUrl?.(specId)}
                title={title}
                className="link"
              >
                {children}
              </SpaceSpecLink>
            );
          }
          return embedSpecUrl ? (
            <a className="link" href={href} title={title} target="_blank" rel="noreferrer">
              {children}
            </a>
          ) : (
            <a className="link" href={href} title={title}>
              {children}
            </a>
          );
        },
      }}
    >
      {body}
    </Markdown>
  );
}
