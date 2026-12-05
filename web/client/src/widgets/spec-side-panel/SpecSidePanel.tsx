import { useEffect, useMemo, useRef, useState } from 'react';
import type { Spec } from '@/entities/spec';
import { CopySpecButtons } from '@/features/copy-spec';
import {
  EmptyState,
  IconButton,
  IconClose,
  IconEdit,
  IconPin,
  IconSearch,
  SearchField,
} from '@/shared/ui';
import { SpecRelatedWork } from '@/widgets/related-changes';
import { SpecCodeLinks } from './SpecCodeLinks';

interface SpecSidePanelProps {
  specs: Spec[];
  currentPage: number;
  selectedSpecId: string | null;
  onSelect: (spec: Spec) => void;
  onClearSelection: () => void;
  onHover: (specId: string | null) => void;
  onEdit: (spec: Spec) => void;
}

/**
 * 우측 핀 패널: 상단 컴팩트 목록(마스터) + 하단 선택 핀 인스펙터(디테일).
 * 목록에서 1클릭으로 핀을 전환하고, 하단 인스펙터에서 복사·수정·코드·Space·변경을 깔끔하게 확인한다.
 */
export function SpecSidePanel({
  specs,
  currentPage,
  selectedSpecId,
  onSelect,
  onClearSelection,
  onHover,
  onEdit,
}: SpecSidePanelProps) {
  const [scope, setScope] = useState<'page' | 'all'>('page');
  const [query, setQuery] = useState('');
  const selectedRef = useRef<HTMLLIElement>(null);

  const pageCount = useMemo(
    () => specs.filter((spec) => spec.pageNumber === currentPage).length,
    [specs, currentPage],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return specs.filter((spec) => {
      if (scope === 'page' && !q && spec.pageNumber !== currentPage) return false;
      if (!q) return true;
      return spec.specId.toLowerCase().includes(q) || spec.name.toLowerCase().includes(q);
    });
  }, [specs, scope, query, currentPage]);

  const selectedSpec = useMemo(
    () => specs.find((spec) => spec.specId === selectedSpecId) ?? null,
    [specs, selectedSpecId],
  );

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedSpecId]);

  return (
    <aside className={`side-panel${selectedSpec ? ' side-panel--has-selection' : ''}`}>
      <div className="side-panel-head">
        <div className="segmented segmented--full" role="tablist" aria-label="핀 보기 범위">
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'page'}
            className={scope === 'page' ? 'active' : ''}
            onClick={() => setScope('page')}
          >
            이 페이지
            <span className="small">{pageCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all'}
            className={scope === 'all' ? 'active' : ''}
            onClick={() => setScope('all')}
          >
            전체
            <span className="small">{specs.length}</span>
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
                : '상단 핀 추가(P)를 누르고 페이지 위 영역을 드래그해 보세요.'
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
                className={`spec-row${selected ? ' spec-row--selected' : ''}`}
                onMouseEnter={() => onHover(spec.specId)}
                onMouseLeave={() => onHover(null)}
              >
                <button type="button" className="spec-row-btn" onClick={() => onSelect(spec)}>
                  <span className="spec-row-top">
                    <span className="spec-chip">{spec.specId}</span>
                    {spec.pageNumber !== currentPage && (
                      <span className="spec-row-page">{spec.pageNumber}p</span>
                    )}
                  </span>
                  <span className="spec-row-name">{spec.name}</span>
                  {spec.description && <span className="spec-row-desc">{spec.description}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selectedSpec && (
        <section
          key={selectedSpec.specId}
          className="spec-inspector"
          aria-label={`${selectedSpec.specId} 상세`}
        >
          <div className="spec-inspector-head">
            <div className="spec-inspector-head-left">
              <span className="spec-chip">{selectedSpec.specId}</span>
              <span className="muted small tabular-nums">{selectedSpec.pageNumber}페이지</span>
            </div>
            <div className="spec-inspector-head-actions">
              <IconButton
                size="sm"
                aria-label={`${selectedSpec.specId} 수정`}
                title="핀 수정"
                onClick={() => onEdit(selectedSpec)}
              >
                <IconEdit size={15} />
              </IconButton>
              <IconButton
                size="sm"
                aria-label="선택 해제"
                title="선택 해제"
                onClick={onClearSelection}
              >
                <IconClose size={15} />
              </IconButton>
            </div>
          </div>

          <div className="spec-inspector-body">
            <div className="spec-inspector-summary">
              <h2 className="spec-inspector-title">{selectedSpec.name}</h2>
              {selectedSpec.description && (
                <p className="spec-inspector-desc">{selectedSpec.description}</p>
              )}
            </div>

            <CopySpecButtons
              key={selectedSpec.specId}
              specId={selectedSpec.specId}
              name={selectedSpec.name}
              layout="compact"
            />

            <SpecCodeLinks specId={selectedSpec.specId} />
            <SpecRelatedWork specId={selectedSpec.specId} />
          </div>
        </section>
      )}
    </aside>
  );
}
