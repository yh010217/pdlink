import Markdown from 'react-markdown';
import { Link } from 'react-router';

type MarkdownNode = { type: string; value?: string; url?: string; children?: MarkdownNode[] };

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
        const parts = child.value.split(/\b(SPEC-[1-9]\d{0,18})\b/g);
        return parts.flatMap((value, index) => {
          if (!value) return [];
          const text = { type: 'text', value };
          return [index % 2 === 0 ? text : { type: 'link', url: `/view/${value}`, children: [text] }];
        });
      });
    }
    visit(node);
  };
}

export function SpaceMarkdown({ body, embedSpecUrl }: { body: string; embedSpecUrl?: (specId: string) => string }) {
  return (
    <Markdown
      skipHtml
      remarkPlugins={[specMentions]}
      components={embedSpecUrl ? {
        a: ({ href, children, title }) => {
          const specId = /^\/view\/(SPEC-\d+)$/.exec(href ?? '')?.[1];
          return specId ? (
            <Link to={embedSpecUrl(specId)} title={title}>{children}</Link>
          ) : (
            <a href={href} title={title} target="_blank" rel="noreferrer">{children}</a>
          );
        },
      } : undefined}
    >
      {body}
    </Markdown>
  );
}
