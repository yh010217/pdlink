import { useEffect, useRef } from 'react';
import type { DocumentPage } from '@/entities/document';

interface PageTocProps {
  pages: DocumentPage[];
  currentPage: number;
  onSelect: (pageNumber: number) => void;
}

/**
 * 좌측 슬림 목차: 페이지 썸네일을 세로로 나열, 현재 페이지 강조, 클릭 시 그 페이지로 이동.
 */
export function PageToc({ pages, currentPage, onSelect }: PageTocProps) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('.toc-item--active');
    if (!list || !item) return;
    const l = list.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    if (r.top < l.top) list.scrollTop += r.top - l.top - 8;
    else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom + 8;
  }, [currentPage]);

  return (
    <nav className="toc" aria-label="페이지 목차">
      <div className="toc-head">
        <span>페이지</span>
        <span className="tabular-nums">{pages.length}</span>
      </div>
      <ol ref={listRef} className="toc-list">
        {pages.map((page) => {
          const active = page.pageNumber === currentPage;
          return (
            <li key={page.pageNumber}>
              <button
                type="button"
                className={`toc-item${active ? ' toc-item--active' : ''}`}
                onClick={() => onSelect(page.pageNumber)}
                aria-current={active ? 'page' : undefined}
                title={`${page.pageNumber}페이지`}
              >
                <span
                  className="toc-thumb"
                  style={
                    page.width > 0 && page.height > 0
                      ? { aspectRatio: `${page.width} / ${page.height}` }
                      : undefined
                  }
                >
                  <img src={page.imageUrl} alt="" loading="lazy" draggable={false} />
                </span>
                <span className="toc-num">{page.pageNumber}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
