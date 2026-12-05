import { useState, type PointerEvent, type ReactNode } from 'react';
import type { SpecPosition } from '@/entities/spec';

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se';

interface DragState {
  mode: DragMode;
  /** 드래그 시작 시 포인터 위치 (0~1) */
  startX: number;
  startY: number;
  origin: SpecPosition;
}

interface SpecBoxEditorProps {
  specId: string;
  name: string;
  position: SpecPosition;
  /** 추가 클래스 (예: 딥링크 하이라이트) */
  className?: string;
  children?: ReactNode;
  /** 놓았을 때 위치가 바뀌었으면 호출 */
  onCommit: (position: SpecPosition) => void;
}

/** 리사이즈 최소 크기(px) — 생성 시 최소 크기와 같다 */
const MIN_SIZE_PX = 8;
const HANDLES: Exclude<DragMode, 'move'>[] = ['nw', 'ne', 'sw', 'se'];

/**
 * 선택된 핀 박스 이동(본체 드래그) / 리사이즈(모서리 핸들) (T1-07 P1).
 * 페이지 이미지와 같은 크기의 컨테이너 안에 렌더링되며, 부모 크기 기준 0~1 좌표로 계산한다.
 */
export function SpecBoxEditor({
  specId,
  name,
  position,
  className = '',
  children,
  onCommit,
}: SpecBoxEditorProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [draft, setDraft] = useState<SpecPosition | null>(null);

  const shown = draft ?? position;

  /** 박스의 부모(페이지 이미지와 같은 크기) 기준 0~1 좌표 */
  const toRatio = (e: PointerEvent<HTMLDivElement>, rect: DOMRect) => ({
    x: (e.clientX - rect.left) / rect.width,
    y: (e.clientY - rect.top) / rect.height,
  });

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const handle = (e.target as HTMLElement).dataset.handle as DragMode | undefined;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toRatio(e, e.currentTarget.parentElement!.getBoundingClientRect());
    setDrag({ mode: handle ?? 'move', startX: p.x, startY: p.y, origin: position });
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const rect = e.currentTarget.parentElement!.getBoundingClientRect();
    const p = toRatio(e, rect);
    setDraft(
      apply(
        drag,
        p.x - drag.startX,
        p.y - drag.startY,
        MIN_SIZE_PX / rect.width,
        MIN_SIZE_PX / rect.height,
      ),
    );
  };

  const handleUp = () => {
    if (!drag) return;
    const result = draft;
    setDrag(null);
    setDraft(null);
    if (result && !samePosition(result, position)) onCommit(result);
  };

  return (
    <div
      className={`pin pin--selected pin--editing ${className}`}
      style={{
        left: `${shown.x1 * 100}%`,
        top: `${shown.y1 * 100}%`,
        width: `${(shown.x2 - shown.x1) * 100}%`,
        height: `${(shown.y2 - shown.y1) * 100}%`,
      }}
      title={`${specId} · ${name} (드래그: 이동, 모서리: 크기 조절)`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={() => {
        setDrag(null);
        setDraft(null);
      }}
    >
      {children}
      <span className="pin-label">{specId}</span>
      {HANDLES.map((handle) => (
        <span key={handle} className={`pin-handle pin-handle--${handle}`} data-handle={handle} />
      ))}
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 드래그 모드에 따라 새 위치 계산. 이미지 밖으로 나가지 않고 최소 크기를 지킨다. */
function apply(drag: DragState, dx: number, dy: number, minW: number, minH: number): SpecPosition {
  const { x1, y1, x2, y2 } = drag.origin;
  if (drag.mode === 'move') {
    const w = x2 - x1;
    const h = y2 - y1;
    const nx = clamp(x1 + dx, 0, 1 - w);
    const ny = clamp(y1 + dy, 0, 1 - h);
    return { x1: nx, y1: ny, x2: nx + w, y2: ny + h };
  }
  let [nx1, ny1, nx2, ny2] = [x1, y1, x2, y2];
  if (drag.mode.includes('w')) nx1 = clamp(x1 + dx, 0, x2 - minW);
  if (drag.mode.includes('e')) nx2 = clamp(x2 + dx, x1 + minW, 1);
  if (drag.mode.includes('n')) ny1 = clamp(y1 + dy, 0, y2 - minH);
  if (drag.mode.includes('s')) ny2 = clamp(y2 + dy, y1 + minH, 1);
  return { x1: nx1, y1: ny1, x2: nx2, y2: ny2 };
}

function samePosition(a: SpecPosition, b: SpecPosition): boolean {
  const eps = 1e-6;
  return (
    Math.abs(a.x1 - b.x1) < eps &&
    Math.abs(a.y1 - b.y1) < eps &&
    Math.abs(a.x2 - b.x2) < eps &&
    Math.abs(a.y2 - b.y2) < eps
  );
}
