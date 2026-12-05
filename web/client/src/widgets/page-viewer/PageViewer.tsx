import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type { DocumentDetail, DocumentPage } from '@/entities/document';
import type { Spec, SpecPosition } from '@/entities/spec';
import { BoxDrawLayer } from '@/features/create-spec';
import { SpecBoxEditor } from '@/features/edit-spec';
import { isTypingTarget } from '@/shared/lib';
import { IconChevronLeft, IconChevronRight } from '@/shared/ui';

export interface PinHighlight {
  specId: string;
  nonce: number;
  source: 'canvas' | 'panel' | 'link';
}

interface PageViewerProps {
  document: DocumentDetail;
  pageNumber: number;
  onPageChange: (pageNumber: number) => void;
  onVisiblePageChange: (pageNumber: number) => void;
  specs: Spec[];
  selectedSpecId: string | null;
  hoveredSpecId: string | null;
  highlight: PinHighlight | null;
  onSelectSpec: (spec: Spec) => void;
  drawMode?: boolean;
  onDrawn?: (pageNumber: number, position: SpecPosition) => void;
  onMoveSpec?: (specId: string, position: SpecPosition) => void;
  keyboardEnabled: boolean;
  onImageError: () => void;
}

const SCROLL_MARGIN = 24;

/**
 * 세로 스크롤 뷰어: 스튜디오 데스크 캔버스 + 페이지 시트 + 핀 오버레이 + 하단 중앙 플로팅 HUD.
 */
export function PageViewer({
  document,
  pageNumber,
  onPageChange,
  onVisiblePageChange,
  specs,
  selectedSpecId,
  hoveredSpecId,
  highlight,
  onSelectSpec,
  drawMode = false,
  onDrawn,
  onMoveSpec,
  keyboardEnabled,
  onImageError,
}: PageViewerProps) {
  const total = document.totalPages;
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRefs = useRef(new Map<number, HTMLDivElement>());
  const visiblePage = useRef<number | null>(null);
  const programmaticTop = useRef<number | null>(null);
  const frame = useRef(0);
  const [playedHighlight, setPlayedHighlight] = useState<PinHighlight | null>(null);

  const specsByPage = useMemo(() => {
    const map = new Map<number, Spec[]>();
    specs.forEach((spec) => {
      const list = map.get(spec.pageNumber);
      if (list) list.push(spec);
      else map.set(spec.pageNumber, [spec]);
    });
    return map;
  }, [specs]);

  const anchor = useRef<{ page: number; ratio: number } | null>(null);

  const saveAnchor = useCallback(() => {
    const stage = stageRef.current;
    const page = visiblePage.current;
    const sheet = page === null ? undefined : sheetRefs.current.get(page);
    if (!stage || page === null || !sheet || sheet.offsetHeight === 0) return;
    anchor.current = {
      page,
      ratio: (stage.scrollTop - offsetInStage(stage, sheet)) / sheet.offsetHeight,
    };
  }, []);

  const scrollStageTo = useCallback(
    (top: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      stage.scrollTop = Math.max(0, top);
      programmaticTop.current = stage.scrollTop;
      saveAnchor();
    },
    [saveAnchor],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    let lastWidth = stage.clientWidth;
    const observer = new ResizeObserver(() => {
      if (stage.clientWidth === lastWidth) return;
      lastWidth = stage.clientWidth;
      const saved = anchor.current;
      const sheet = saved && sheetRefs.current.get(saved.page);
      if (!saved || !sheet) return;
      scrollStageTo(offsetInStage(stage, sheet) + saved.ratio * sheet.offsetHeight);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [scrollStageTo, total]);

  const adoptPage = (n: number) => {
    if (visiblePage.current === n) return;
    visiblePage.current = n;
    onVisiblePageChange(n);
  };

  useLayoutEffect(() => {
    if (visiblePage.current === pageNumber) return;
    const stage = stageRef.current;
    const sheet = sheetRefs.current.get(pageNumber);
    if (!stage || !sheet) return;
    visiblePage.current = pageNumber;
    scrollStageTo(offsetInStage(stage, sheet) - SCROLL_MARGIN);
  }, [pageNumber, scrollStageTo]);

  const highlightPage =
    highlight && highlight.source !== 'canvas' && highlight.specId === selectedSpecId
      ? specs.find((spec) => spec.specId === highlight.specId)?.pageNumber
      : undefined;
  useLayoutEffect(() => {
    if (highlightPage === undefined) return;
    const stage = stageRef.current;
    const pin = stage?.querySelector<HTMLElement>('.pin--highlight');
    if (!stage || !pin) return;
    const s = stage.getBoundingClientRect();
    const p = pin.getBoundingClientRect();
    visiblePage.current = highlightPage;
    if (p.top >= s.top && p.bottom <= s.bottom) {
      saveAnchor();
      return;
    }
    scrollStageTo(stage.scrollTop + (p.top + p.height / 2) - (s.top + s.height / 2));
  }, [highlight, highlightPage, saveAnchor, scrollStageTo]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const handleScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const stage = stageRef.current;
      if (!stage) return;
      if (programmaticTop.current !== null) {
        if (Math.abs(stage.scrollTop - programmaticTop.current) < 2) return;
        programmaticTop.current = null;
      }
      const n = mostVisiblePage(stage, sheetRefs.current, total);
      if (n !== null) adoptPage(n);
      saveAnchor();
    });
  };

  useEffect(() => {
    if (!keyboardEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft' && pageNumber > 1) onPageChange(pageNumber - 1);
      if (e.key === 'ArrowRight' && pageNumber < total) onPageChange(pageNumber + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardEnabled, pageNumber, total, onPageChange]);

  if (total === 0) {
    return <div className="viewer-empty">페이지가 없습니다.</div>;
  }

  const renderPin = (spec: Spec) => {
    const selected = spec.specId === selectedSpecId;
    const emphasis = selected && highlight?.specId === spec.specId ? highlight : null;
    const isLink = emphasis?.source === 'link';
    const accent = emphasis && emphasis !== playedHighlight && (
      <span
        key={emphasis.nonce}
        className={`pin-accent${isLink ? ' pin-accent--spotlight' : ''}`}
        aria-hidden="true"
      >
        <span
          className="pin-sheen"
          onAnimationEnd={isLink ? () => setPlayedHighlight(emphasis) : undefined}
        />
        <span
          className="pin-ring"
          onAnimationEnd={!isLink ? () => setPlayedHighlight(emphasis) : undefined}
        />
        {isLink && <span className="pin-ring pin-ring--secondary" />}
      </span>
    );
    if (onMoveSpec && !drawMode && selected) {
      return (
        <SpecBoxEditor
          key={spec.specId}
          specId={spec.specId}
          name={spec.name}
          position={spec.position}
          className={emphasis ? 'pin--highlight' : ''}
          onCommit={(position) => onMoveSpec(spec.specId, position)}
        >
          {accent}
        </SpecBoxEditor>
      );
    }
    const classNames = [
      'pin',
      selected && 'pin--selected',
      spec.specId === hoveredSpecId && 'pin--hovered',
      emphasis && 'pin--highlight',
      drawMode && 'pin--passive',
    ]
      .filter(Boolean)
      .join(' ');
    const { x1, y1, x2, y2 } = spec.position;
    return (
      <button
        type="button"
        key={spec.specId}
        className={classNames}
        style={{
          left: `${x1 * 100}%`,
          top: `${y1 * 100}%`,
          width: `${(x2 - x1) * 100}%`,
          height: `${(y2 - y1) * 100}%`,
        }}
        title={`${spec.specId} · ${spec.name}`}
        aria-pressed={selected}
        onClick={() => {
          adoptPage(spec.pageNumber);
          onSelectSpec(spec);
        }}
      >
        {accent}
        <span className="pin-label">{spec.specId}</span>
      </button>
    );
  };

  return (
    <div className="viewer">
      <div ref={stageRef} className="viewer-stage" onScroll={handleScroll}>
        <div className="viewer-pages">
          {document.pages.map((page) => (
            <div
              key={page.pageNumber}
              ref={(el) => {
                if (el) sheetRefs.current.set(page.pageNumber, el);
                else sheetRefs.current.delete(page.pageNumber);
              }}
              className="viewer-sheet"
              data-page={page.pageNumber}
            >
              <div
                className={`viewer-canvas${drawMode ? ' viewer-canvas--draw' : ''}`}
                style={aspectStyle(page)}
              >
                <img
                  src={page.imageUrl}
                  alt={`${document.title} ${page.pageNumber}페이지`}
                  className="viewer-image"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={onImageError}
                />
                {onDrawn && (
                  <BoxDrawLayer
                    active={drawMode}
                    onDrawn={(position) => {
                      adoptPage(page.pageNumber);
                      onDrawn(page.pageNumber, position);
                    }}
                  />
                )}
                {specsByPage.get(page.pageNumber)?.map(renderPin)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 캔버스 정중앙 하단 플로팅 페이지 HUD */}
      <div className="viewer-hud" aria-label="페이지 이동">
        <button
          type="button"
          className="viewer-hud-btn"
          disabled={pageNumber <= 1}
          onClick={() => onPageChange(pageNumber - 1)}
          aria-label="이전 페이지"
          title="이전 페이지 (←)"
        >
          <IconChevronLeft size={15} />
        </button>
        <span className="viewer-hud-page" aria-live="polite">
          {pageNumber} / {total}
        </span>
        <button
          type="button"
          className="viewer-hud-btn"
          disabled={pageNumber >= total}
          onClick={() => onPageChange(pageNumber + 1)}
          aria-label="다음 페이지"
          title="다음 페이지 (→)"
        >
          <IconChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

function aspectStyle(page: DocumentPage): CSSProperties | undefined {
  if (!(page.width > 0 && page.height > 0)) return undefined;
  return { aspectRatio: `${page.width} / ${page.height}` };
}

function offsetInStage(stage: HTMLElement, el: HTMLElement): number {
  return el.getBoundingClientRect().top - stage.getBoundingClientRect().top + stage.scrollTop;
}

function mostVisiblePage(
  stage: HTMLElement,
  sheets: Map<number, HTMLElement>,
  total: number,
): number | null {
  const view = stage.getBoundingClientRect();
  let best: number | null = null;
  let bestVisible = 0;
  for (let n = 1; n <= total; n++) {
    const sheet = sheets.get(n);
    if (!sheet) continue;
    const rect = sheet.getBoundingClientRect();
    if (rect.top >= view.bottom) break;
    const visible = Math.min(rect.bottom, view.bottom) - Math.max(rect.top, view.top);
    if (visible > bestVisible) {
      bestVisible = visible;
      best = n;
    }
  }
  return best;
}
