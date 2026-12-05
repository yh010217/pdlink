import Markdown from 'react-markdown';
import { SpaceSpecLink } from './SpaceSpecPreview';
import {
  inlineParagraph,
  spaceMarkdownSource,
  specIdFromHref,
  specMentions,
} from './spaceMarkdownSyntax';

export function SpaceMarkdown({
  body,
  embedSpecUrl,
  inline = false,
}: {
  body: string;
  embedSpecUrl?: (specId: string) => string;
  inline?: boolean;
}) {
  const source = spaceMarkdownSource(body, inline);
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
          const specId = specIdFromHref(href);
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
