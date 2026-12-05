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

export interface PinHighlight {
  specId: string;
  nonce: number;
  source: 'canvas' | 'panel' | 'link';
}

interface PageViewerProps {
  document: DocumentDetail;
  /** 현재 페이지(URL). 화면에 보이는 페이지와 다르면 그 페이지로 스크롤한다 (목차 클릭, 딥링크, 뒤로가기) */
  pageNumber: number;
  /** 명시적 페이지 이동 요청 (키보드 ←/→) */
  onPageChange: (pageNumber: number) => void;
  /** 스크롤 등으로 화면에 가장 많이 보이는 페이지가 바뀜 (이 경우 다시 스크롤하지 않는다) */
  onVisiblePageChange: (pageNumber: number) => void;
  /** 문서의 모든 핀 */
  specs: Spec[];
  selectedSpecId: string | null;
  hoveredSpecId: string | null;
  /** 선택할 때 모서리를 강조한다. 링크로 열면 주변도 잠시 어둡게 한다. */
  highlight: PinHighlight | null;
  /** 뷰어에서 핀 클릭 (핀이 있는 페이지는 이미 화면에 보이므로 스크롤하지 않는다) */
  onSelectSpec: (spec: Spec) => void;
  /** 핀 추가 모드 (없으면 읽기 전용) */
  drawMode?: boolean;
  onDrawn?: (pageNumber: number, position: SpecPosition) => void;
  /** 선택된 핀 이동/리사이즈 저장 (없으면 이동 불가 — embed 등 읽기 전용) */
  onMoveSpec?: (specId: string, position: SpecPosition) => void;
  /** 키보드 ←/→ 페이지 이동 (다이얼로그 열려 있을 땐 끈다) */
  keyboardEnabled: boolean;
  /** 서명된 이미지 URL 만료 등으로 이미지 로딩 실패 시 */
  onImageError: () => void;
}

/** 페이지로 스크롤할 때 위쪽 여백(px) */
const SCROLL_MARGIN = 24;

/**
 * 세로 스크롤 뷰어 (T1-06 → T1-15). 모든 페이지를 위아래로 이어 보여 주고, 핀 오버레이·박스 그리기는 페이지마다 붙는다.
 * 오버레이는 이미지와 같은 크기의 컨테이너 안에서 % 좌표로 그려 창 크기가 바뀌어도 위치가 맞는다.
 * 페이지 크기(width/height)로 자리를 먼저 잡아 두므로 이미지가 늦게 로딩돼도 스크롤 위치가 흔들리지 않는다.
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
  /** 화면 기준 현재 페이지. URL(pageNumber)과 다를 때만 스크롤 이동한다 */
  const visiblePage = useRef<number | null>(null);
  /** 코드로 스크롤한 위치 — 이 위치에서 난 scroll 이벤트는 현재 페이지 계산에서 무시 */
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

  /** 폭이 바뀌면(창 크기, 목차·패널 접기) 페이지 높이도 바뀌므로 "현재 페이지 안의 위치 비율"을 기억해 복원한다 */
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

  /** 스크롤 없이 현재 페이지만 바꾼다 (이미 보이는 페이지에서 핀 클릭/그리기) */
  const adoptPage = (n: number) => {
    if (visiblePage.current === n) return;
    visiblePage.current = n;
    onVisiblePageChange(n);
  };

  // URL 페이지가 화면 페이지와 다르면 그 페이지 맨 위로 이동
  useLayoutEffect(() => {
    if (visiblePage.current === pageNumber) return;
    const stage = stageRef.current;
    const sheet = sheetRefs.current.get(pageNumber);
    if (!stage || !sheet) return;
    visiblePage.current = pageNumber;
    scrollStageTo(offsetInStage(stage, sheet) - SCROLL_MARGIN);
  }, [pageNumber, scrollStageTo]);

  // 화면을 그리기 전에 스크롤을 마쳐 새 강조 효과가 도착한 위치에서 시작되도록 한다.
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
    // 효과만 다시 마운트해 같은 핀을 재선택해도 버튼 포커스와 편집 상태를 보존한다.
    const accent = emphasis && emphasis !== playedHighlight && (
      <span
        key={emphasis.nonce}
        className={`pin-accent${emphasis.source === 'link' ? ' pin-accent--spotlight' : ''}`}
        aria-hidden="true"
        onAnimationEnd={(event) => {
          // 링크는 모서리보다 늦게 끝나는 주변 강조까지 기다린다.
          if (emphasis.source !== 'link' || event.target === event.currentTarget) {
            setPlayedHighlight(emphasis);
          }
        }}
      >
        <span className="pin-corner pin-corner--nw" />
        <span className="pin-corner pin-corner--ne" />
        <span className="pin-corner pin-corner--sw" />
        <span className="pin-corner pin-corner--se" />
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
      <div className="viewer-indicator" aria-live="polite">
        {pageNumber} / {total}
      </div>
    </div>
  );
}

/** 페이지 비율로 자리를 미리 잡는다 (크기 정보가 없으면 이미지 원래 크기를 따른다) */
function aspectStyle(page: DocumentPage): CSSProperties | undefined {
  if (!(page.width > 0 && page.height > 0)) return undefined;
  return { aspectRatio: `${page.width} / ${page.height}` };
}

/** 스크롤 컨테이너 안에서 요소의 위쪽 위치(스크롤 좌표) */
function offsetInStage(stage: HTMLElement, el: HTMLElement): number {
  return el.getBoundingClientRect().top - stage.getBoundingClientRect().top + stage.scrollTop;
}

/** 화면에 가장 많이 보이는 페이지 (같으면 앞 페이지) */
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
