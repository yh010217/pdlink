import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import {
  fetchDocument,
  isDocumentProcessing,
  useDocumentPolling,
  type DocumentDetail,
} from '@/entities/document';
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
import {
  Button,
  IconArrowLeft,
  IconButton,
  IconFiles,
  IconPin,
  LoadingState,
  Modal,
  toast,
} from '@/shared/ui';
import { PageToc } from '@/widgets/page-toc';
import { PageViewer, type PinHighlight } from '@/widgets/page-viewer';
import { SpecSidePanel } from '@/widgets/spec-side-panel';

/**
 * 문서 뷰어: 풀폭 상단 바 + 3단 워크스페이스(슬림 목차 · 스튜디오 캔버스 · 마스터-디테일 핀 인스펙터).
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

  const ready = document?.processingStatus === 'READY';
  const processing = isDocumentProcessing(document?.processingStatus);
  const total = document?.totalPages ?? 0;
  const requestedPage = Number(searchParams.get('page') ?? '1');
  const pageNumber =
    total === 0 ? 1 : clamp(Number.isFinite(requestedPage) ? requestedPage : 1, 1, total);
  const highlightParam = searchParams.get('highlight');
  const dialogOpen = draft !== null || issued !== null || editing !== null;

  const loadDocument = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const doc = await fetchDocument(docId, signal);
        if (signal?.aborted) return;
        setDocument(doc);
        setLoadError(null);
      } catch (err) {
        if (signal?.aborted) return;
        const notFound = err instanceof ApiError && (err.status === 404 || err.status === 400);
        if (notFound) setDocument(null);
        setLoadError(notFound ? `${docId} 문서가 없거나 삭제됐습니다.` : errorMessage(err));
      }
    },
    [docId],
  );
  useDocumentPolling(processing, loadDocument);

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
    const request = new AbortController();
    void loadDocument(request.signal);
    return () => request.abort();
  }, [loadDocument]);

  useEffect(() => {
    if (ready) void loadSpecs();
  }, [ready, loadSpecs]);

  const lastReload = useRef(0);
  const handleImageError = useCallback(() => {
    if (Date.now() - lastReload.current < 30_000) return;
    lastReload.current = Date.now();
    void loadDocument();
  }, [loadDocument]);

  const goToPage = useCallback(
    (n: number, highlightSpecId?: string) => {
      const next = new URLSearchParams();
      next.set('page', String(n));
      if (highlightSpecId) next.set('highlight', highlightSpecId);
      setSearchParams(next, { state: highlightSpecId ? { viewerPinSelection: true } : null });
    },
    [setSearchParams],
  );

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

  useEffect(() => {
    if (!ready || dialogOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P') setDrawMode((v) => !v);
      if (e.key === 'Escape') setDrawMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ready, dialogOpen]);

  const handleMoveSpec = (specId: string, position: SpecPosition) => {
    setSpecs((prev) => prev?.map((s) => (s.specId === specId ? { ...s, position } : s)) ?? null);
    updateSpec(specId, { position })
      .then(() => toast(`${specId} 위치를 저장했습니다.`, 'success'))
      .catch((err) => {
        toast(errorMessage(err), 'error');
        void loadSpecs();
      });
  };

  if (loadError && !processing) {
    return (
      <section className="notice">
        <h1>문서를 열 수 없습니다</h1>
        <p className="muted">{loadError}</p>
        <div>
          <Link to="/" className="link">
            <IconArrowLeft size={16} />
            문서 목록으로
          </Link>
        </div>
      </section>
    );
  }
  if (!document) {
    return <LoadingState label="문서를 불러오는 중…" centered />;
  }
  if (!ready) {
    return (
      <section className="notice">
        <span className="doc-id">{document.docId}</span>
        <h1>{document.title}</h1>
        {processing ? (
          <>
            <LoadingState label="페이지 준비 중…" />
            <p className="muted" role="status">
              {loadError
                ? '처리 상태를 다시 확인하는 중입니다.'
                : '문서 목록으로 돌아가도 서버에서 계속 처리합니다.'}
            </p>
          </>
        ) : (
          <>
            <h2>페이지를 준비하지 못했습니다</h2>
            {document.processingError && <p className="muted">{document.processingError}</p>}
            <p className="muted">파일을 확인한 뒤 다시 올려 주세요.</p>
          </>
        )}
        <div>
          <Link to="/" className="link">
            <IconArrowLeft size={16} />
            문서 목록으로
          </Link>
        </div>
      </section>
    );
  }

  const workspaceClass = [
    'viewer-workspace',
    !tocOpen && 'viewer-workspace--toc-closed',
    !panelOpen && 'viewer-workspace--panel-closed',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className="viewer-page">
      <header className="viewer-header">
        <div className="viewer-header-left">
          <IconButton
            size="lg"
            active={tocOpen}
            onClick={() => setTocOpen((v) => !v)}
            title={tocOpen ? '페이지 목차 접기' : `페이지 목차 펼치기 (${pageNumber}/${document.totalPages})`}
            aria-label={tocOpen ? '페이지 목차 접기' : '페이지 목차 펼치기'}
            aria-expanded={tocOpen}
            aria-pressed={tocOpen}
          >
            <IconFiles size={18} />
          </IconButton>
          <span className="viewer-header-divider" aria-hidden="true" />
          <h1 className="viewer-title" title={document.title}>
            <span className="viewer-title-text">{document.title}</span>
            <span className="doc-id">{document.docId}</span>
          </h1>
          <span className="viewer-page-count">{document.totalPages}페이지</span>
        </div>

        <div className="viewer-actions">
          <AddPagesButton
            docId={docId}
            onAdded={setDocument}
            pasteEnabled={!dialogOpen}
            className="btn btn--ghost"
          />
          <Button
            variant={drawMode ? 'selected' : 'outline'}
            className={`viewer-pin-btn${drawMode ? ' viewer-pin-btn--active' : ''}`}
            onClick={() => setDrawMode((v) => !v)}
            title={drawMode ? '페이지에서 영역을 드래그하세요 (Esc 종료)' : '핀 추가 모드 (P)'}
            aria-pressed={drawMode}
          >
            {drawMode ? (
              <>
                <span className="viewer-live-dot" aria-hidden="true" />
                <span>핀 추가 중</span>
              </>
            ) : (
              <>
                <IconPin size={15} />
                <span>핀 추가</span>
                <kbd className="kbd">P</kbd>
              </>
            )}
          </Button>
          <span className="viewer-header-divider" aria-hidden="true" />
          <button
            type="button"
            className={`viewer-panel-btn${panelOpen ? ' viewer-panel-btn--active' : ''}`}
            onClick={() => {
              setPanelOpen((v) => !v);
              setHoveredSpecId(null);
            }}
            title={panelOpen ? '핀 패널 접기' : `핀 패널 펼치기 (전체 ${specs.length})`}
            aria-label={panelOpen ? '핀 패널 접기' : '핀 패널 펼치기'}
            aria-expanded={panelOpen}
            aria-pressed={panelOpen}
          >
            <IconPin size={16} />
            <span>{specs.length}</span>
          </button>
        </div>
      </header>

      {drawMode && (
        <div className="viewer-draw-banner" role="status">
          <span>페이지 위에서 스펙 영역을 드래그하세요</span>
          <kbd className="kbd">Esc</kbd>
          <Button size="sm" variant="ghost" onClick={() => setDrawMode(false)}>
            종료
          </Button>
        </div>
      )}

      <div className={workspaceClass}>
        {tocOpen ? (
          <PageToc pages={document.pages} currentPage={pageNumber} onSelect={(n) => goToPage(n)} />
        ) : (
          <div aria-hidden="true" />
        )}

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
            <SpecSidePanel
              specs={specs}
              currentPage={pageNumber}
              selectedSpecId={selectedSpecId}
              onSelect={handleSelectFromPanel}
              onClearSelection={() => setSelectedSpecId(null)}
              onHover={setHoveredSpecId}
              onEdit={setEditing}
            />
          )}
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
          <p style={{ marginTop: 0 }}>
            <strong>{issued.name}</strong>
          </p>
          <p className="muted" style={{ marginTop: 0 }}>
            코드 주석에 붙여 넣어 기획서와 연결하세요.
          </p>
          <CopySpecButtons specId={issued.specId} name={issued.name} />
          <div className="form-actions">
            <span className="spacer" />
            <Button onClick={() => setIssued(null)} autoFocus>
              닫기
            </Button>
          </div>
        </Modal>
      )}

      {editing && (
        <EditSpecDialog
          spec={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            toast('저장했습니다.', 'success');
            void loadSpecs();
          }}
          onDeleted={(specId) => {
            setEditing(null);
            if (selectedSpecId === specId) setSelectedSpecId(null);
            toast(`${specId}를 삭제했습니다.`, 'success');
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
