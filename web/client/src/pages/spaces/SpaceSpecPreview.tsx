import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { fetchDocument, type DocumentDetail } from '@/entities/document';
import type { SpecDetail } from '@/entities/spec';
import { createSpecLoader, SpecLoaderContext } from './spaceSpecLoader';

interface ActivePreview {
  id: string;
  kind: 'spec' | 'document';
  anchor: DOMRect;
}

export function SpaceSpecLink({
  specId,
  to,
  title,
  className,
  children,
}: {
  specId: string;
  to?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to ?? `/view/${specId}`}
      className={className}
      data-preview-spec={specId}
      title={title}
    >
      {children}
    </Link>
  );
}

/**
 * 한 화면에서 현재 Ctrl로 가리키는 링크 옆에 미리보기 카드를 띄운다.
 * 카드는 입력과 포커스를 가로채지 않으며, 뷰포트 경계에 맞춰 위치를 보정한다.
 */
export function SpaceSpecPreviews({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const hovered = useRef<HTMLAnchorElement | null>(null);
  const ctrlPressed = useRef(false);
  const [active, setActive] = useState<ActivePreview | null>(null);
  const [loadSpec] = useState(createSpecLoader);

  const showForLink = (link: HTMLAnchorElement | null) => {
    if (!link) {
      setActive(null);
      return;
    }
    const { previewDoc, previewSpec } = link.dataset;
    const id = previewDoc ?? previewSpec;
    if (id)
      setActive({
        id,
        kind: previewDoc ? 'document' : 'spec',
        anchor: link.getBoundingClientRect(),
      });
  };

  useEffect(() => {
    function reset() {
      ctrlPressed.current = false;
      hovered.current = null;
      setActive(null);
    }

    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActive(null);
      if (event.key !== 'Control' || event.repeat) return;
      ctrlPressed.current = true;
      const focused = previewLink(document.activeElement);
      const link = hovered.current ?? (container.current?.contains(focused) ? focused : null);
      showForLink(link);
    }

    function keyUp(event: KeyboardEvent) {
      if (event.key !== 'Control') return;
      ctrlPressed.current = false;
      setActive(null);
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
    <SpecLoaderContext.Provider value={loadSpec}>
      <div
        ref={container}
        onPointerOver={(event) => {
          const link = previewLink(event.target);
          if (!link || link === previewLink(event.relatedTarget)) return;
          hovered.current = link;
          ctrlPressed.current = event.ctrlKey;
          if (event.ctrlKey) showForLink(link);
        }}
        onPointerOut={(event) => {
          const link = previewLink(event.target);
          if (!link || link !== hovered.current || link === previewLink(event.relatedTarget))
            return;
          hovered.current = null;
          setActive(null);
        }}
        onPointerMove={(event) => {
          if (event.ctrlKey === ctrlPressed.current) return;
          ctrlPressed.current = event.ctrlKey;
          const link = previewLink(event.target);
          if (event.ctrlKey) showForLink(link);
          else setActive(null);
        }}
        onFocus={(event) => {
          const link = previewLink(event.target);
          if (link && ctrlPressed.current) showForLink(link);
        }}
        onBlur={() => {
          const data = hovered.current?.dataset;
          if (active && active.id !== (data?.previewDoc ?? data?.previewSpec)) setActive(null);
        }}
      >
        {children}
        {active &&
          createPortal(
            <HoverPreview key={`${active.kind}:${active.id}`} preview={active} />,
            document.body,
          )}
      </div>
    </SpecLoaderContext.Provider>
  );
}

function previewLink(target: EventTarget | null): HTMLAnchorElement | null {
  return target instanceof Element
    ? target.closest('a[data-preview-spec], a[data-preview-doc]')
    : null;
}

const VIEWPORT_PAD = 12;
const ANCHOR_GAP = 10;

function HoverPreview({ preview: { id, kind, anchor } }: { preview: ActivePreview }) {
  const cardRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    function place(element: HTMLDivElement) {
      const { offsetWidth: width, offsetHeight: height } = element;
      const spaceBelow = window.innerHeight - anchor.bottom - VIEWPORT_PAD;
      const above = spaceBelow < height + ANCHOR_GAP && anchor.top > spaceBelow;
      const desiredTop = above ? anchor.top - ANCHOR_GAP - height : anchor.bottom + ANCHOR_GAP;
      const top = Math.max(
        VIEWPORT_PAD,
        Math.min(desiredTop, window.innerHeight - VIEWPORT_PAD - height),
      );
      const left = Math.max(
        VIEWPORT_PAD,
        Math.min(anchor.left, window.innerWidth - VIEWPORT_PAD - width),
      );
      element.style.top = `${top}px`;
      element.style.left = `${left}px`;
    }
    place(card);
    const observer = new ResizeObserver(() => place(card));
    observer.observe(card);
    return () => observer.disconnect();
  }, [anchor]);

  return (
    <div ref={cardRef} className="space-spec-preview" role="status">
      <span className="spec-chip" style={{ alignSelf: 'flex-start' }}>
        {id}
      </span>
      {kind === 'spec' ? <SpecPreview specId={id} /> : <DocumentPreview docId={id} />}
    </div>
  );
}

function SpecPreview({ specId }: { specId: string }) {
  const { spec, failed } = usePreviewSpec(specId, true, 120);
  return (
    <>
      {failed && <p className="muted small">SPEC을 불러오지 못했습니다.</p>}
      {!failed && !spec && <p className="muted small">미리보기 불러오는 중…</p>}
      {spec && <SpecPreviewContent spec={spec} />}
    </>
  );
}

function DocumentPreview({ docId }: { docId: string }) {
  const [result, setResult] = useState<DocumentDetail | 'error' | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    const timer = window.setTimeout(() => {
      fetchDocument(docId, request.signal)
        .then((value) => {
          if (!request.signal.aborted) setResult(value);
        })
        .catch(() => {
          if (!request.signal.aborted) setResult('error');
        });
    }, 120);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [docId]);

  if (result === 'error') return <p className="muted small">기획서를 불러오지 못했습니다.</p>;
  if (!result) return <p className="muted small">미리보기 불러오는 중…</p>;
  const cover = result.pages[0];
  return (
    <>
      <strong>{result.title}</strong>
      <small className="muted">{result.totalPages}페이지</small>
      {cover && !imageFailed && (
        <img
          className="space-document-preview-cover"
          src={cover.imageUrl}
          alt=""
          onError={() => setImageFailed(true)}
        />
      )}
    </>
  );
}

function usePreviewSpec(specId: string, enabled: boolean, delay: number) {
  const loadSpec = useContext(SpecLoaderContext);
  const [spec, setSpec] = useState<SpecDetail | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const timer = window.setTimeout(() => {
      loadSpec(specId)
        .then((value) => {
          if (!disposed) setSpec(value);
        })
        .catch(() => {
          if (!disposed) setFailed(true);
        });
    }, delay);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [specId, enabled, delay, loadSpec]);
  return { spec, failed };
}

export function SpaceSpecCard({
  specId,
  label,
  to,
}: {
  specId: string;
  label?: string | null;
  to?: string;
}) {
  const card = useRef<HTMLAnchorElement>(null);
  const [near, setNear] = useState(false);
  const { spec, failed } = usePreviewSpec(specId, near, 0);

  useEffect(() => {
    if (!card.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      const frame = window.requestAnimationFrame(() => setNear(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' },
    );
    observer.observe(card.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Link ref={card} to={to ?? `/view/${specId}`} className="space-spec-card">
      <span className="spec-chip">{specId}</span>
      {spec ? (
        <SpecPreviewContent spec={spec} label={label} />
      ) : (
        <>
          {label && <strong>{label}</strong>}
          {failed && <small className="muted">SPEC 정보를 불러오지 못했습니다.</small>}
          {near && !failed && (
            <small className="muted" role="status">
              SPEC 불러오는 중…
            </small>
          )}
        </>
      )}
      <small className="space-spec-card-link">기획서에서 보기 ↗</small>
    </Link>
  );
}

function SpecPreviewContent({ spec, label }: { spec: SpecDetail; label?: string | null }) {
  return (
    <>
      <strong>
        {label || spec.name}
        {spec.deleted ? ' (삭제됨)' : ''}
      </strong>
      {spec.description && <p className="space-spec-preview-description">{spec.description}</p>}
      <small className="muted">
        {spec.document.title} · {spec.document.pageNumber}페이지
      </small>
      {!spec.deleted && spec.document.pageImageUrl && (
        <SpecAreaImage spec={spec} url={spec.document.pageImageUrl} />
      )}
    </>
  );
}

function SpecAreaImage({ spec, url }: { spec: SpecDetail; url: string }) {
  const [imageRatio, setImageRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const { x1, y1, x2, y2 } = spec.position;
  const width = x2 - x1;
  const height = y2 - y1;
  if (failed || width <= 0 || height <= 0) return null;
  const cropRatio = imageRatio && (imageRatio * width) / height;
  return (
    <div
      className="space-spec-preview-image"
      style={
        cropRatio
          ? {
              aspectRatio: cropRatio,
              width: `min(100%, ${cropRatio * 150}px)`,
            }
          : undefined
      }
    >
      <img
        alt=""
        src={url}
        onLoad={(event) => {
          const image = event.currentTarget;
          if (image.naturalHeight) setImageRatio(image.naturalWidth / image.naturalHeight);
        }}
        onError={() => setFailed(true)}
        style={{
          width: `${100 / width}%`,
          left: `${(-100 * x1) / width}%`,
          top: `${(-100 * y1) / height}%`,
          visibility: cropRatio ? 'visible' : 'hidden',
        }}
      />
    </div>
  );
}
