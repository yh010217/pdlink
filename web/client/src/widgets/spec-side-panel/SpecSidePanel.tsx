import { useEffect, useMemo, useRef, useState } from 'react';
import type { Spec } from '@/entities/spec';
import { CopySpecButtons } from '@/features/copy-spec';
import { Button, EmptyState, IconEdit, IconPin, IconSearch, SearchField } from '@/shared/ui';
import { SpecRelatedWork } from '@/widgets/related-changes';
import { SpecCodeLinks } from './SpecCodeLinks';

interface SpecSidePanelProps {
  /** 문서의 모든 핀 */
  specs: Spec[];
  currentPage: number;
  selectedSpecId: string | null;
  onSelect: (spec: Spec) => void;
  onHover: (specId: string | null) => void;
  onEdit: (spec: Spec) => void;
}

/** 우측 핀 목록 (T1-08). 현재 페이지 / 전체 전환, ID·이름 검색, 선택한 핀은 복사 버튼 노출. */
export function SpecSidePanel({
  specs,
  currentPage,
  selectedSpecId,
  onSelect,
  onHover,
  onEdit,
}: SpecSidePanelProps) {
  const [scope, setScope] = useState<'page' | 'all'>('page');
  const [query, setQuery] = useState('');
  const selectedRef = useRef<HTMLLIElement>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return specs.filter((spec) => {
      if (scope === 'page' && !q && spec.pageNumber !== currentPage) return false;
      if (!q) return true;
      return spec.specId.toLowerCase().includes(q) || spec.name.toLowerCase().includes(q);
    });
  }, [specs, scope, query, currentPage]);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedSpecId]);

  return (
    <aside className="side-panel">
      <div className="side-panel-head">
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'page'}
            className={`tab${scope === 'page' ? ' tab--active' : ''}`}
            onClick={() => setScope('page')}
          >
            이 페이지
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all'}
            className={`tab${scope === 'all' ? ' tab--active' : ''}`}
            onClick={() => setScope('all')}
          >
            전체 {specs.length}
          </button>
        </div>
        <SearchField
          placeholder="ID / 이름 검색"
          value={query}
          onChange={setQuery}
          aria-label="핀 검색"
        />
      </div>

      {visible.length === 0 ? (
        <div className="side-panel-empty">
          <EmptyState
            compact
            icon={query ? <IconSearch size={18} /> : <IconPin size={18} />}
            title={query ? '검색 결과가 없습니다' : '등록된 핀이 없습니다'}
            description={
              query
                ? '다른 ID나 이름으로 검색해 보세요.'
                : '핀 추가(P)를 누르고 페이지 위 영역을 드래그해 핀을 만들어 보세요.'
            }
          />
        </div>
      ) : (
        <ul className="side-panel-list">
          {visible.map((spec) => {
            const selected = spec.specId === selectedSpecId;
            return (
              <li
                key={spec.specId}
                ref={selected ? selectedRef : undefined}
                className={`spec-item${selected ? ' spec-item--selected' : ''}`}
                onMouseEnter={() => onHover(spec.specId)}
                onMouseLeave={() => onHover(null)}
              >
                <button type="button" className="spec-item-main" onClick={() => onSelect(spec)}>
                  <span className="spec-item-id">
                    <span className="spec-chip">{spec.specId}</span>
                    {spec.pageNumber !== currentPage && <small>{spec.pageNumber}p</small>}
                  </span>
                  <span className="spec-item-name">{spec.name}</span>
                  {spec.description && <span className="spec-item-desc">{spec.description}</span>}
                </button>
                {selected && <SpecCodeLinks specId={spec.specId} />}
                {selected && <SpecRelatedWork key={spec.specId} specId={spec.specId} />}
                {selected && (
                  <div className="spec-item-actions">
                    <CopySpecButtons key={spec.specId} specId={spec.specId} name={spec.name}>
                      <Button
                        className="action-btn"
                        icon={<IconEdit size={16} />}
                        onClick={() => onEdit(spec)}
                      >
                        수정
                      </Button>
                    </CopySpecButtons>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
