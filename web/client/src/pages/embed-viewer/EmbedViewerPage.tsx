import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { fetchDocument, type DocumentDetail } from '@/entities/document';
import { fetchSpecs, type Spec } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { postToParent, spaceReturnPath } from '@/shared/lib';
import { PageViewer, type PinHighlight } from '@/widgets/page-viewer';
import { SpecRelatedWork } from '@/widgets/related-changes';

/**
 * Embed(iframe) 뷰어 (T1-11) — `/embed/docs/:docId?page=N&highlight=SPEC-x&theme=dark`.
 * 읽기 전용 최소 UI: 페이지 + 핀 오버레이 + 선택한 핀 정보. 편집은 "웹에서 열기"로.
 */
export function EmbedViewerPage() {
  const { docId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [specs, setSpecs] = useState<Spec[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(
    searchParams.get('highlight'),
  );
  const [highlight, setHighlight] = useState<PinHighlight | null>(() => {
    const specId = searchParams.get('highlight');
    return specId ? { specId, nonce: 1, source: 'link' } : null;
  });

  const total = document?.totalPages ?? 0;
  const requested = Number(searchParams.get('page') ?? '1');
  const pageNumber = total === 0 ? 1 : Math.min(total, Math.max(1, Math.trunc(requested) || 1));

  const load = useCallback(() => {
    fetchDocument(docId)
      .then(setDocument)
      .catch((err) => setError(errorMessage(err)));
    fetchSpecs(docId)
      .then(setSpecs)
      .catch(() => setSpecs([]));
  }, [docId]);

  useEffect(load, [load]);

  // 부모가 goto로 다른 스펙을 열면 URL의 highlight가 바뀐다 → 링크 강조 갱신
  // (렌더 중 이전 값과 비교해 상태 조정 — React 권장 패턴, effect 연쇄 렌더 방지)
  const highlightParam = searchParams.get('highlight');
  const [prevParam, setPrevParam] = useState(highlightParam);
  if (prevParam !== highlightParam) {
    setPrevParam(highlightParam);
    if (highlightParam) {
      setSelectedSpecId(highlightParam);
      setHighlight({ specId: highlightParam, nonce: (highlight?.nonce ?? 0) + 1, source: 'link' });
    }
  }

  useEffect(() => {
    postToParent({ type: 'specChanged', specId: selectedSpecId });
  }, [selectedSpecId]);

  const goToPage = (n: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(n));
    next.delete('highlight');
    setSearchParams(next, { replace: true });
  };

  if (error) return <p className="embed-message">{error}</p>;
  if (!document) return <p className="embed-message muted">불러오는 중…</p>;

  const selected = specs.find((s) => s.specId === selectedSpecId) ?? null;
  const returnToSpace = spaceReturnPath(searchParams);
  const webUrl = selected
    ? `/docs/${docId}?page=${selected.pageNumber}&highlight=${selected.specId}`
    : `/docs/${docId}?page=${pageNumber}`;

  return (
    <div className="embed-viewer">
      <div className="embed-header">
        {returnToSpace && <Link className="btn btn--small" to={returnToSpace}>← Space</Link>}
        <strong className="embed-title" title={document.title}>
          {document.title}
        </strong>
        <a className="btn btn--small" href={webUrl} target="_blank" rel="noreferrer">
          웹에서 열기
        </a>
      </div>
      <PageViewer
        document={document}
        pageNumber={pageNumber}
        onPageChange={goToPage}
        onVisiblePageChange={goToPage}
        specs={specs}
        selectedSpecId={selectedSpecId}
        hoveredSpecId={null}
        highlight={highlight}
        onSelectSpec={(spec) => {
          setSelectedSpecId(spec.specId);
          setHighlight((previous) => ({
            specId: spec.specId,
            nonce: (previous?.nonce ?? 0) + 1,
            source: 'canvas',
          }));
        }}
        keyboardEnabled
        onImageError={load}
      />
      {selected && (
        <div className="embed-spec">
          <span className="spec-item-id">{selected.specId}</span>
          <strong>{selected.name}</strong>
          {selected.description && <p className="pre-wrap">{selected.description}</p>}
          <SpecRelatedWork key={selected.specId} specId={selected.specId} embed />
        </div>
      )}
    </div>
  );
}
