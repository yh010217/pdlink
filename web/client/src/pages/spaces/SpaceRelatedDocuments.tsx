import { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Space } from '@/entities/space';
import type { SpecDetail } from '@/entities/spec';
import { Button } from '@/shared/ui';
import { spaceLinkedSpecIds } from './spaceMarkdownSyntax';
import { SpecLoaderContext, type SpecLoader } from './spaceSpecLoader';

type Document = Pick<SpecDetail['document'], 'docId' | 'title'>;
type DocumentResult = { documents: Document[]; failed: number };
const PARALLEL_SPEC_LOOKUPS = 6;

async function loadDocuments(
  specIds: string[],
  loadSpec: SpecLoader,
  signal: AbortSignal,
): Promise<DocumentResult> {
  const found: Array<Document | undefined> = new Array(specIds.length);
  let next = 0;
  let failed = 0;
  async function load() {
    while (!signal.aborted && next < specIds.length) {
      const index = next++;
      try {
        const { docId, title } = (await loadSpec(specIds[index])).document;
        found[index] = { docId, title };
      } catch {
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(specIds.length, PARALLEL_SPEC_LOOKUPS) }, load));
  const documents = new Map<string, Document>();
  for (const doc of found) {
    if (doc && !documents.has(doc.docId)) documents.set(doc.docId, doc);
  }
  return { documents: [...documents.values()], failed };
}

export function SpaceRelatedDocuments({
  space,
  embedReturnUrl,
}: {
  space: Space;
  embedReturnUrl?: string;
}) {
  const specIds = useMemo(() => spaceLinkedSpecIds(space), [space]);
  const [opened, setOpened] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<DocumentResult | null>(null);
  const loadSpec = useContext(SpecLoaderContext);

  useEffect(() => {
    if (!opened || !specIds.length) return;
    const request = new AbortController();
    void loadDocuments(specIds, loadSpec, request.signal).then((data) => {
      if (!request.signal.aborted) setResult(data);
    });
    return () => request.abort();
  }, [opened, specIds, loadSpec, attempt]);

  if (!specIds.length) return null;

  return (
    <details
      className="space-related-documents"
      onToggle={(event) => {
        if (event.currentTarget.open) setOpened(true);
      }}
    >
      <summary>
        관련 기획서{result?.documents.length ? ` (${result.documents.length})` : ''}
      </summary>
      {opened && !result && (
        <p className="muted small" role="status">
          관련 기획서를 불러오는 중…
        </p>
      )}
      {result && result.documents.length > 0 && (
        <ul className="space-related-documents-list">
          {result.documents.map(({ docId, title }) => {
            const path = `/docs/${docId}`;
            return (
              <li key={docId}>
                <Link
                  className="link"
                  to={
                    embedReturnUrl
                      ? `/embed${path}?${new URLSearchParams({ returnToSpace: embedReturnUrl })}`
                      : path
                  }
                >
                  {title}
                </Link>
                <small className="muted">{docId}</small>
              </li>
            );
          })}
        </ul>
      )}
      {!!result?.failed && (
        <div className="space-related-documents-status">
          <p className="muted small" role="status">
            SPEC {result.failed}개의 원본 기획서를 확인하지 못했습니다.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setResult(null);
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        </div>
      )}
    </details>
  );
}
