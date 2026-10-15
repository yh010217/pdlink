import { useEffect, useRef } from 'react';
import type { DocumentDetail } from '@/entities/document';
import type { Spec, SpecPosition } from '@/entities/spec';
import { BoxDrawLayer } from '@/features/create-spec';
import { isTypingTarget } from '@/shared/lib';

interface PageViewerProps {
  document: DocumentDetail;
  pageNumber: number;
  onPageChange: (pageNumber: number) => void;
  /** 현재 페이지의 핀 */
  specs: Spec[];
  selectedSpecId: string | null;
  hoveredSpecId: string | null;
  /** 반짝임 대상 (딥링크 highlight, T1-10). 값이 바뀌면 애니메이션 재시작 */
  highlight: { specId: string; nonce: number } | null;
  onSelectSpec: (specId: string) => void;
  drawMode: boolean;
  onDrawn: (position: SpecPosition) => void;
  /** 키보드 ←/→ 페이지 이동 (다이얼로그 열려 있을 땐 끈다) */
  keyboardEnabled: boolean;
  /** 서명된 이미지 URL 만료 등으로 이미지 로딩 실패 시 */
  onImageError: () => void;
}

/**
 * 캐러셀 뷰어 (T1-06). 페이지 이미지 + 핀 오버레이 + 박스 그리기 + 썸네일 스트립.
 * 오버레이는 이미지와 같은 크기의 컨테이너 안에서 % 좌표로 그려 창 크기가 바뀌어도 위치가 맞는다.
 */
export function PageViewer({
  document,
  pageNumber,
  onPageChange,
  specs,
  selectedSpecId,
  hoveredSpecId,
  highlight,
  onSelectSpec,
  drawMode,
  onDrawn,
  keyboardEnabled,
  onImageError,
}: PageViewerProps) {
  const total = document.totalPages;
  const page = document.pages[pageNumber - 1];
  const highlightRef = useRef<HTMLButtonElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);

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

  // 인접 페이지 이미지 미리 받기
  useEffect(() => {
    [pageNumber - 1, pageNumber + 1].forEach((n) => {
      const adjacent = document.pages[n - 1];
      if (adjacent) new Image().src = adjacent.imageUrl;
    });
  }, [document, pageNumber]);

  // 하이라이트 대상 박스가 화면 밖이면 보이게
  useEffect(() => {
    highlightRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    });
  }, [highlight, pageNumber]);

  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pageNumber]);

  if (!page) {
    return <div className="viewer-empty">페이지가 없습니다.</div>;
  }

  return (
    <div className="viewer">
      <div className="viewer-nav">
        <button
          type="button"
          className="btn"
          onClick={() => onPageChange(pageNumber - 1)}
          disabled={pageNumber <= 1}
        >
          ← 이전
        </button>
        <span className="viewer-page-count">
          {pageNumber} / {total}
        </span>
        <button
          type="button"
          className="btn"
          onClick={() => onPageChange(pageNumber + 1)}
          disabled={pageNumber >= total}
        >
          다음 →
        </button>
      </div>

      <div className="viewer-stage">
        <div className={`viewer-canvas${drawMode ? ' viewer-canvas--draw' : ''}`}>
          <img
            key={page.imageUrl}
            src={page.imageUrl}
            alt={`${document.title} ${pageNumber}페이지`}
            className="viewer-image"
            draggable={false}
            onError={onImageError}
          />
          <BoxDrawLayer active={drawMode} onDrawn={onDrawn} />
          {specs.map((spec) => {
            const isHighlight = highlight?.specId === spec.specId;
            const classNames = [
              'pin',
              spec.specId === selectedSpecId && 'pin--selected',
              spec.specId === hoveredSpecId && 'pin--hovered',
              isHighlight && 'pin--highlight',
              drawMode && 'pin--passive',
            ]
              .filter(Boolean)
              .join(' ');
            const { x1, y1, x2, y2 } = spec.position;
            return (
              <button
                type="button"
                key={isHighlight ? `${spec.specId}-${highlight.nonce}` : spec.specId}
                ref={isHighlight ? highlightRef : undefined}
                className={classNames}
                style={{
                  left: `${x1 * 100}%`,
                  top: `${y1 * 100}%`,
                  width: `${(x2 - x1) * 100}%`,
                  height: `${(y2 - y1) * 100}%`,
                }}
                title={`${spec.specId} · ${spec.name}`}
                onClick={() => onSelectSpec(spec.specId)}
              >
                <span className="pin-label">{spec.specId}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="viewer-thumbs">
        {document.pages.map((p) => (
          <button
            type="button"
            key={p.pageNumber}
            ref={p.pageNumber === pageNumber ? activeThumbRef : undefined}
            className={`viewer-thumb${p.pageNumber === pageNumber ? ' viewer-thumb--active' : ''}`}
            onClick={() => onPageChange(p.pageNumber)}
            title={`${p.pageNumber}페이지`}
          >
            <img src={p.imageUrl} alt="" loading="lazy" draggable={false} />
            <span>{p.pageNumber}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
