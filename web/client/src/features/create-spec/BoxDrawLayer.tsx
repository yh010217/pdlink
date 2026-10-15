import { useRef, useState, type PointerEvent } from 'react';
import type { SpecPosition } from '@/entities/spec';

interface BoxDrawLayerProps {
  /** 핀 추가 모드일 때만 그리기 가능 (실수 드래그 방지) */
  active: boolean;
  onDrawn: (position: SpecPosition) => void;
}

/** 화면 기준 최소 크기(px). 이보다 작으면 클릭 실수로 보고 무시한다. */
const MIN_SIZE_PX = 8;

interface Point {
  x: number;
  y: number;
}

/**
 * 페이지 이미지 위에 겹쳐 박스를 그리는 레이어 (T1-07).
 * 부모(이미지와 같은 크기의 relative 컨테이너) 기준으로 0~1 비율 좌표를 만든다 → 해상도와 무관 (C-01).
 */
export function BoxDrawLayer({ active, onDrawn }: BoxDrawLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<Point | null>(null);
  const [current, setCurrent] = useState<Point | null>(null);

  if (!active) return null;

  /** 화면 좌표 → 레이어 기준 0~1 (밖으로 나가면 경계에 맞춤) */
  const toRatio = (e: PointerEvent): Point => {
    const rect = layerRef.current!.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / rect.width),
      y: clamp((e.clientY - rect.top) / rect.height),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = toRatio(e);
    setStart(point);
    setCurrent(point);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start) setCurrent(toRatio(e));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!start) return;
    const end = toRatio(e);
    const rect = layerRef.current!.getBoundingClientRect();
    setStart(null);
    setCurrent(null);
    const widthPx = Math.abs(end.x - start.x) * rect.width;
    const heightPx = Math.abs(end.y - start.y) * rect.height;
    if (widthPx < MIN_SIZE_PX || heightPx < MIN_SIZE_PX) return;
    onDrawn(normalize(start, end));
  };

  const draft = start && current ? normalize(start, current) : null;

  return (
    <div
      ref={layerRef}
      className="draw-layer"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setStart(null);
        setCurrent(null);
      }}
    >
      {draft && (
        <div
          className="draw-layer-draft"
          style={{
            left: `${draft.x1 * 100}%`,
            top: `${draft.y1 * 100}%`,
            width: `${(draft.x2 - draft.x1) * 100}%`,
            height: `${(draft.y2 - draft.y1) * 100}%`,
          }}
        />
      )}
    </div>
  );
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** 드래그 방향과 무관하게 좌상단/우하단으로 정렬 */
function normalize(a: Point, b: Point): SpecPosition {
  return {
    x1: Math.min(a.x, b.x),
    y1: Math.min(a.y, b.y),
    x2: Math.max(a.x, b.x),
    y2: Math.max(a.y, b.y),
  };
}
