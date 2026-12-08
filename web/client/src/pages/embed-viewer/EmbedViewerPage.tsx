import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import {
  fetchDocument,
  isDocumentProcessing,
  useDocumentPolling,
  type DocumentDetail,
} from '@/entities/document';
import { fetchSpecs, type Spec } from '@/entities/spec';
import { ApiError, errorMessage } from '@/shared/api';
import { postToParent, spaceReturnPath } from '@/shared/lib';
import { PageViewer, type PinHighlight } from '@/widgets/page-viewer';
import { SpecRelatedWork } from '@/widgets/related-changes';

/**
 * Embed(iframe) 뷰어 (T1-11) — `/embed/docs/:docId?page=N&highlight=SPEC-x&theme=dark`.
 * 읽기 전용 최소 UI: 페이지 + 핀 오버레이 + 선택한 핀 정보. 편집은 "웹에서 열기"로.
 */
export function EmbedViewerPage() {
  const { docId = '' } = useParams();
  return <EmbedViewer key={docId} docId={docId} />;
}

function EmbedViewer({ docId }: { docId: string }) {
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
  const processing = isDocumentProcessing(document?.processingStatus);
  const ready = document?.processingStatus === 'READY';

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const detail = await fetchDocument(docId, signal);
        if (signal?.aborted) return;
        setDocument(detail);
        setError(null);
      } catch (err) {
        if (signal?.aborted) return;
        if (err instanceof ApiError && (err.status === 400 || err.status === 404)) setDocument(null);
        setError(errorMessage(err));
      }
    },
    [docId],
  );

  useEffect(() => {
    const request = new AbortController();
    void load(request.signal);
    return () => request.abort();
  }, [load]);
  useDocumentPolling(processing, load);

  useEffect(() => {
    if (!ready) return;
    fetchSpecs(docId)
      .then(setSpecs)
      .catch(() => setSpecs([]));
  }, [docId, ready]);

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

  if (processing) {
    return <p className="embed-message muted" role="status">페이지 준비 중…</p>;
  }
  if (error) return <p className="embed-message">{error}</p>;
  if (!document) return <p className="embed-message muted">불러오는 중…</p>;
  if (!ready) return <p className="embed-message">{document.processingError ?? '페이지 준비 실패'}</p>;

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
        onImageError={() => void load()}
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
