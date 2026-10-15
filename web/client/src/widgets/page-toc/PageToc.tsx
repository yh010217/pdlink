import { useEffect, useRef } from 'react';
import type { DocumentPage } from '@/entities/document';
import { IconFiles, IconPanelLeftClose } from '@/shared/ui';

interface PageTocProps {
  pages: DocumentPage[];
  currentPage: number;
  onSelect: (pageNumber: number) => void;
  onCollapse: () => void;
}

/**
 * 좌측 목차 (T1-15): 페이지 썸네일을 세로로 나열, 현재 페이지 강조, 클릭 시 그 페이지로 이동.
 * 썸네일은 원본 페이지 이미지를 축소해 쓴다 (J-03-07, lazy 로딩).
 */
export function PageToc({ pages, currentPage, onSelect, onCollapse }: PageTocProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // 본문을 스크롤해 현재 페이지가 바뀌면 목차도 따라가게 (목차 영역 안에서만 스크롤)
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
    <nav className="toc" aria-label="목차">
      <div className="pane-head">
        <strong className="pane-title">
          <IconFiles size={16} />
          목차
        </strong>
        <button
          type="button"
          className="icon-btn icon-btn--lg"
          onClick={onCollapse}
          title="목차 접기"
          aria-label="목차 접기"
        >
          <IconPanelLeftClose size={20} />
        </button>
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
