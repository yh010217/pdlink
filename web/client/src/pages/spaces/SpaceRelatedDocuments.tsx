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
  editing = false,
}: {
  space: Space;
  embedReturnUrl?: string;
  editing?: boolean;
}) {
  const specIds = useMemo(() => spaceLinkedSpecIds(space), [space]);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<DocumentResult | null>(null);
  const loadSpec = useContext(SpecLoaderContext);

  useEffect(() => {
    if (!specIds.length) return;
    const request = new AbortController();
    void loadDocuments(specIds, loadSpec, request.signal).then((data) => {
      if (!request.signal.aborted) setResult(data);
    });
    return () => request.abort();
  }, [specIds, loadSpec, attempt]);

  if (!specIds.length) return null;

  return (
    <div className="space-roles">
      <span className="space-roles-label">관련 기획서</span>
      <div className="space-role-chips">
        {!result && (
          <span className="muted small" role="status">
            불러오는 중…
          </span>
        )}
        {result?.documents.map(({ docId, title }) => {
          if (editing) {
            return (
              <span className="spec-chip" key={docId} title={title}>
                {docId}
              </span>
            );
          }
          const path = `/docs/${docId}`;
          return (
            <Link
              key={docId}
              className="spec-chip"
              data-preview-doc={docId}
              aria-label={`${docId} ${title}`}
              to={
                embedReturnUrl
                  ? `/embed${path}?${new URLSearchParams({ returnToSpace: embedReturnUrl })}`
                  : path
              }
            >
              {docId}
            </Link>
          );
        })}
        {!!result?.failed && (
          <Button
            size="sm"
            variant="ghost"
            title={`${result.failed}개 SPEC의 원본 기획서를 확인하지 못했습니다.`}
            onClick={() => {
              setResult(null);
              setAttempt((value) => value + 1);
            }}
          >
            다시 조회
          </Button>
        )}
      </div>
    </div>
  );
}
