import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { fetchDocument, type DocumentDetail } from '@/entities/document';
import {
  fetchSpecs,
  updateSpec,
  type Spec,
  type SpecDetail,
  type SpecPosition,
} from '@/entities/spec';
import { CopySpecButtons } from '@/features/copy-spec';
import { CreateSpecDialog } from '@/features/create-spec';
import { EditSpecDialog } from '@/features/edit-spec';
import { AddPagesButton } from '@/features/upload-document';
import { ApiError, errorMessage } from '@/shared/api';
import { isTypingTarget, useStoredBoolean } from '@/shared/lib';
import { IconFiles, IconPin, Modal, toast } from '@/shared/ui';
import { PageToc } from '@/widgets/page-toc';
import { PageViewer, type PinHighlight } from '@/widgets/page-viewer';
import { SpecSidePanel } from '@/widgets/spec-side-panel';

/**
 * 문서 뷰어 (T1-06 ~ T1-10, 레이아웃 T1-15).
 * 좌측 목차 · 가운데 세로 스크롤 페이지 · 우측 핀 목록. 목차/핀 목록은 접을 수 있다.
 * URL: `/docs/:docId?page=N&highlight=SPEC-x`
 * - 목차 클릭·다른 페이지 핀 선택·←/→ 이동은 히스토리에 남겨 뒤로가기로 돌아간다.
 * - 스크롤로 현재 페이지가 바뀌면 URL만 교체(replace)한다.
 */
export function DocumentViewerPage() {
  const { docId = '' } = useParams();
  return <DocumentViewer key={docId} docId={docId} />;
}

function DocumentViewer({ docId }: { docId: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [loadedSpecs, setSpecs] = useState<Spec[] | null>(null);
  const specs = loadedSpecs ?? [];
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [hoveredSpecId, setHoveredSpecId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<PinHighlight | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const [draft, setDraft] = useState<{ pageNumber: number; position: SpecPosition } | null>(null);
  const [tocOpen, setTocOpen] = useStoredBoolean('devpbara.viewer.toc', true);
  const [panelOpen, setPanelOpen] = useStoredBoolean('devpbara.viewer.panel', true);
  const [issued, setIssued] = useState<SpecDetail | null>(null);
  const [editing, setEditing] = useState<Spec | null>(null);

  const total = document?.totalPages ?? 0;
  const requestedPage = Number(searchParams.get('page') ?? '1');
  const pageNumber =
    total === 0 ? 1 : clamp(Number.isFinite(requestedPage) ? requestedPage : 1, 1, total);
  const highlightParam = searchParams.get('highlight');
  const dialogOpen = draft !== null || issued !== null || editing !== null;

  // ---- 데이터 로딩 ----
  const loadDocument = useCallback(() => {
    return fetchDocument(docId)
      .then((doc) => {
        setDocument(doc);
        setLoadError(null);
      })
      .catch((err) => {
        const notFound = err instanceof ApiError && (err.status === 404 || err.status === 400);
        setLoadError(notFound ? `${docId} 문서가 없거나 삭제됐습니다.` : errorMessage(err));
      });
  }, [docId]);

  // 핀 목록을 받은 뒤 URL의 대상을 선택한다. 이력의 각 링크에서 강조를 한 번만 시작한다.
  const highlightEntry = highlightParam ? location.key : null;
  const [handledLink, setHandledLink] = useState<{
    entry: string | null;
    missingSpecId: string | null;
  }>({ entry: null, missingSpecId: null });
  if (loadedSpecs && handledLink.entry !== highlightEntry) {
    const linkedSpec = loadedSpecs.find((spec) => spec.specId === highlightParam);
    setHandledLink({ entry: highlightEntry, missingSpecId: linkedSpec ? null : highlightParam });
    if (linkedSpec) {
      const source = location.state?.viewerPinSelection ? 'panel' : 'link';
      setSelectedSpecId(linkedSpec.specId);
      const alreadySelected =
        source === 'panel' &&
        selectedSpecId === linkedSpec.specId &&
        highlight?.source === source &&
        highlight.specId === linkedSpec.specId;
      if (!alreadySelected) {
        setHighlight({ specId: linkedSpec.specId, nonce: (highlight?.nonce ?? 0) + 1, source });
      }
    }
  }
  useEffect(() => {
    if (handledLink.missingSpecId) {
      toast(`${handledLink.missingSpecId}는 이 문서에 없거나 삭제된 스펙입니다.`, 'error');
    }
  }, [handledLink]);

  const loadSpecs = useCallback(() => {
    return fetchSpecs(docId)
      .then(setSpecs)
      .catch(() => setSpecs([]));
  }, [docId]);

  useEffect(() => {
    void loadDocument();
    void loadSpecs();
  }, [loadDocument, loadSpecs]);

  // 서명된 이미지 URL이 만료되면 문서를 다시 받아 새 URL로 교체 (연속 실패 방지: 30초에 한 번)
  const lastReload = useRef(0);
  const handleImageError = useCallback(() => {
    if (Date.now() - lastReload.current < 30_000) return;
    lastReload.current = Date.now();
    void loadDocument();
  }, [loadDocument]);

  // ---- 페이지 이동 ----
  const goToPage = useCallback(
    (n: number, highlightSpecId?: string) => {
      const next = new URLSearchParams();
      next.set('page', String(n));
      if (highlightSpecId) next.set('highlight', highlightSpecId);
      setSearchParams(next, { state: highlightSpecId ? { viewerPinSelection: true } : null });
    },
    [setSearchParams],
  );

  /** 스크롤로 보이는 페이지가 바뀜 → 히스토리를 쌓지 않고 URL만 맞춘다 */
  const handleVisiblePageChange = useCallback(
    (n: number) => {
      setSearchParams(new URLSearchParams({ page: String(n) }), { replace: true });
    },
    [setSearchParams],
  );

  const handleSelectSpec = (spec: Spec, source: 'canvas' | 'panel' = 'canvas') => {
    setSelectedSpecId(spec.specId);
    setHighlight((previous) => ({
      specId: spec.specId,
      nonce: (previous?.nonce ?? 0) + 1,
      source,
    }));
  };

  const handleSelectFromPanel = (spec: Spec) => {
    handleSelectSpec(spec, 'panel');
    if (spec.pageNumber !== pageNumber) {
      goToPage(spec.pageNumber, spec.specId);
    }
  };

  // ---- 핀 추가 모드: P 키 토글 ----
  useEffect(() => {
    if (dialogOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P') setDrawMode((v) => !v);
      if (e.key === 'Escape') setDrawMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen]);

  /** 박스 이동/리사이즈 저장 (T1-07 P1). 화면은 먼저 바꾸고, 실패하면 다시 불러온다. */
  const handleMoveSpec = (specId: string, position: SpecPosition) => {
    setSpecs((prev) => prev?.map((s) => (s.specId === specId ? { ...s, position } : s)) ?? null);
    updateSpec(specId, { position })
      .then(() => toast(`${specId} 위치를 저장했습니다.`))
      .catch((err) => {
        toast(errorMessage(err), 'error');
        void loadSpecs();
      });
  };

  // ---- 렌더 ----
  if (loadError) {
    return (
      <section className="notice">
        <h1>문서를 열 수 없습니다</h1>
        <p>{loadError}</p>
        <Link to="/" className="link">
          문서 목록으로
        </Link>
      </section>
    );
  }
  if (!document) {
    return <p className="muted">불러오는 중…</p>;
  }

  return (
    <section className={`viewer-page${tocOpen ? '' : ' viewer-page--toc-closed'}`}>
      {tocOpen && (
        <PageToc pages={document.pages} currentPage={pageNumber} onSelect={(n) => goToPage(n)} />
      )}

      <div className="viewer-main">
        <div className="viewer-header">
          <div className="viewer-header-start">
            <button
              type="button"
              className={`icon-btn icon-btn--lg${tocOpen ? ' icon-btn--active' : ''}`}
              onClick={() => setTocOpen((v) => !v)}
              title={tocOpen ? '목차 접기' : `목차 펼치기 (${pageNumber} / ${document.totalPages})`}
              aria-label={tocOpen ? '목차 접기' : '목차 펼치기'}
              aria-expanded={tocOpen}
              aria-pressed={tocOpen}
            >
              <IconFiles size={20} />
            </button>
          </div>
          <h1 className="viewer-title" title={document.title}>
            <span className="viewer-title-text">{document.title}</span>
            <span className="doc-id">{document.docId}</span>
          </h1>
          <div className="viewer-actions">
            <AddPagesButton
              docId={docId}
              onAdded={setDocument}
              pasteEnabled={!dialogOpen}
              className="btn btn--text"
            />
            <button
              type="button"
              className="btn btn--text viewer-pin-add"
              onClick={() => setDrawMode((v) => !v)}
              title={drawMode ? '페이지에서 영역을 드래그하세요 (Esc 종료)' : '핀 추가 모드 (P)'}
              aria-pressed={drawMode}
            >
              {drawMode ? '핀 추가 중 (Esc)' : '+ 핀 추가 (P)'}
            </button>
            <button
              type="button"
              className={`icon-btn icon-btn--lg viewer-panel-toggle${panelOpen ? ' icon-btn--active' : ''}`}
              onClick={() => {
                setPanelOpen((v) => !v);
                setHoveredSpecId(null);
              }}
              title={panelOpen ? '핀 목록 접기' : `핀 목록 펼치기 (전체 ${specs.length})`}
              aria-label={panelOpen ? '핀 목록 접기' : '핀 목록 펼치기'}
              aria-expanded={panelOpen}
              aria-pressed={panelOpen}
            >
              <IconPin size={20} />
            </button>
          </div>
        </div>

        <div className={`viewer-body${panelOpen ? '' : ' viewer-body--panel-closed'}`}>
          {/* 패널 토글은 헤더에만 두고, 열린 상태를 활성 배경으로 표시한다. */}
          <PageViewer
            document={document}
            pageNumber={pageNumber}
            onPageChange={(n) => goToPage(n)}
            onVisiblePageChange={handleVisiblePageChange}
            specs={specs}
            selectedSpecId={selectedSpecId}
            hoveredSpecId={hoveredSpecId}
            highlight={highlight}
            onSelectSpec={handleSelectSpec}
            drawMode={drawMode && !dialogOpen}
            onDrawn={(n, position) => setDraft({ pageNumber: n, position })}
            onMoveSpec={handleMoveSpec}
            keyboardEnabled={!dialogOpen}
            onImageError={handleImageError}
          />
          <div className="viewer-side">
            {panelOpen && (
              <>
                <div className="pane-head">
                  <strong className="pane-title">
                    <IconPin size={16} />핀 목록
                  </strong>
                </div>
                <SpecSidePanel
                  specs={specs}
                  currentPage={pageNumber}
                  selectedSpecId={selectedSpecId}
                  onSelect={handleSelectFromPanel}
                  onHover={setHoveredSpecId}
                  onEdit={setEditing}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {draft && (
        <CreateSpecDialog
          docId={docId}
          pageNumber={draft.pageNumber}
          position={draft.position}
          onCancel={() => setDraft(null)}
          onCreated={(created) => {
            setDraft(null);
            setIssued(created);
            setSelectedSpecId(created.specId);
            void loadSpecs();
          }}
        />
      )}

      {issued && (
        <Modal title={`${issued.specId} 발급됨`} onClose={() => setIssued(null)}>
          <p>
            <strong>{issued.name}</strong>
          </p>
          <p className="muted">코드 주석에 붙여 넣어 기획서와 연결하세요.</p>
          <CopySpecButtons specId={issued.specId} name={issued.name} />
          <div className="form-actions">
            <span className="spacer" />
            <button type="button" className="btn" onClick={() => setIssued(null)} autoFocus>
              닫기
            </button>
          </div>
        </Modal>
      )}

      {editing && (
        <EditSpecDialog
          spec={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            toast('저장했습니다.');
            void loadSpecs();
          }}
          onDeleted={(specId) => {
            setEditing(null);
            if (selectedSpecId === specId) setSelectedSpecId(null);
            toast(`${specId}를 삭제했습니다.`);
            void loadSpecs();
          }}
        />
      )}
    </section>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.trunc(value)));
}
