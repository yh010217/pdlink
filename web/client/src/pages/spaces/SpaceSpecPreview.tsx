import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { fetchSpec, type SpecDetail } from '@/entities/spec';

export function SpaceSpecLink({ specId, to, title, className, children }: {
  specId: string;
  to?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link to={to ?? `/view/${specId}`} className={className} data-preview-spec={specId} title={title}>
      {children}
    </Link>
  );
}

/** 한 화면에서 현재 Ctrl로 가리키는 링크만 미리 본다. 카드는 입력과 포커스를 가로채지 않는다. */
export function SpaceSpecPreviews({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const hovered = useRef<HTMLAnchorElement | null>(null);
  const ctrlPressed = useRef(false);
  const [activeSpec, setActiveSpec] = useState<string | null>(null);

  useEffect(() => {
    function reset() {
      ctrlPressed.current = false;
      hovered.current = null;
      setActiveSpec(null);
    }

    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActiveSpec(null);
      if (event.key !== 'Control' || event.repeat) return;
      ctrlPressed.current = true;
      const focused = specLink(document.activeElement);
      const link = hovered.current ?? (container.current?.contains(focused) ? focused : null);
      setActiveSpec(link?.dataset.previewSpec ?? null);
    }

    function keyUp(event: KeyboardEvent) {
      if (event.key !== 'Control') return;
      ctrlPressed.current = false;
      setActiveSpec(null);
    }

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', reset);
    };
  }, []);

  return (
    <div
      ref={container}
      onPointerOver={event => {
        const link = specLink(event.target);
        if (!link || link === specLink(event.relatedTarget)) return;
        hovered.current = link;
        ctrlPressed.current = event.ctrlKey;
        if (event.ctrlKey) setActiveSpec(link.dataset.previewSpec ?? null);
      }}
      onPointerOut={event => {
        const link = specLink(event.target);
        if (!link || link !== hovered.current || link === specLink(event.relatedTarget)) return;
        hovered.current = null;
        setActiveSpec(null);
      }}
      onPointerMove={event => {
        if (event.ctrlKey === ctrlPressed.current) return;
        ctrlPressed.current = event.ctrlKey;
        const link = specLink(event.target);
        setActiveSpec(event.ctrlKey ? link?.dataset.previewSpec ?? null : null);
      }}
      onFocus={event => {
        const link = specLink(event.target);
        if (link && ctrlPressed.current) setActiveSpec(link.dataset.previewSpec ?? null);
      }}
      onBlur={() => {
        if (activeSpec !== hovered.current?.dataset.previewSpec) setActiveSpec(null);
      }}
    >
      {children}
      {activeSpec && createPortal(<SpecPreview key={activeSpec} specId={activeSpec} />, document.body)}
    </div>
  );
}

function specLink(target: EventTarget | null): HTMLAnchorElement | null {
  return target instanceof Element ? target.closest('a[data-preview-spec]') : null;
}

function SpecPreview({ specId }: { specId: string }) {
  const [spec, setSpec] = useState<SpecDetail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const delay = window.setTimeout(() => {
      fetchSpec(specId, request.signal).then(setSpec).catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    }, 120);
    return () => {
      window.clearTimeout(delay);
      request.abort();
    };
  }, [specId]);

  return (
    <div className="space-spec-preview" role="status">
      <small className="muted">{specId}</small>
      {failed && <p>SPEC을 불러오지 못했습니다.</p>}
      {!failed && !spec && <p>미리보기 불러오는 중…</p>}
      {spec && (
        <>
          <strong>{spec.name}{spec.deleted ? ' (삭제됨)' : ''}</strong>
          {spec.description && <p className="space-spec-preview-description">{spec.description}</p>}
          <small className="muted">{spec.document.title} · {spec.document.pageNumber}쪽</small>
          {!spec.deleted && spec.document.pageImageUrl && <SpecAreaImage spec={spec} url={spec.document.pageImageUrl} />}
        </>
      )}
    </div>
  );
}

function SpecAreaImage({ spec, url }: { spec: SpecDetail; url: string }) {
  const [imageRatio, setImageRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const { x1, y1, x2, y2 } = spec.position;
  const width = x2 - x1;
  const height = y2 - y1;
  if (failed || width <= 0 || height <= 0) return null;
  const cropRatio = imageRatio && imageRatio * width / height;
  return (
    <div className="space-spec-preview-image" style={cropRatio ? {
      aspectRatio: cropRatio,
      width: `min(100%, ${cropRatio * 150}px)`,
    } : undefined}>
      <img
        alt=""
        src={url}
        onLoad={event => {
          const image = event.currentTarget;
          if (image.naturalHeight) setImageRatio(image.naturalWidth / image.naturalHeight);
        }}
        onError={() => setFailed(true)}
        style={{
          width: `${100 / width}%`,
          left: `${-100 * x1 / width}%`,
          top: `${-100 * y1 / height}%`,
          visibility: cropRatio ? 'visible' : 'hidden',
        }}
      />
    </div>
  );
}
