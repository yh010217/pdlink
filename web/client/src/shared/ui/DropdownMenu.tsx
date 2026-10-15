import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { IconMore } from './icons';

interface DropdownMenuProps {
  /** 버튼의 접근 가능한 이름 (예: "문서 메뉴") */
  label: string;
  children: ReactNode;
}

/**
 * `⋯` 버튼 + 펼침 메뉴. 바깥 클릭·Esc·항목 선택 시 닫힌다.
 * 내용은 `MenuItem`(동작), `MenuInfo`(읽기 전용 정보), `MenuDivider`로 구성.
 * 메뉴는 버튼 기준 오른쪽 정렬로 아래에 뜬다 — 부모에 overflow: hidden이 있으면 잘린다.
 */
export function DropdownMenu({ label, children }: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="menu" ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className={`icon-btn${open ? ' icon-btn--active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={label}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <IconMore size={20} />
      </button>
      {open && (
        <div
          id={menuId}
          className="menu-pop"
          role="menu"
          aria-label={label}
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest('[role="menuitem"]')) return;
            setOpen(false);
            triggerRef.current?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              setOpen(false);
              triggerRef.current?.focus();
              return;
            }
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
            );
            if (items.length === 0) return;
            const current = items.indexOf(document.activeElement as HTMLButtonElement);
            const next =
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? items.length - 1
                  : (current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
            items[next].focus();
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

interface MenuItemProps {
  onSelect: () => void;
  icon?: ReactNode;
  /** 삭제 등 위험 동작 */
  danger?: boolean;
  children: ReactNode;
}

export function MenuItem({ onSelect, icon, danger = false, children }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={`menu-item${danger ? ' menu-item--danger' : ''}`}
      onClick={onSelect}
    >
      {icon}
      {children}
    </button>
  );
}

/** 메뉴 안 읽기 전용 정보 줄 (예: 수정일) */
export function MenuInfo({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="menu-info" role="none">
      {icon}
      {children}
    </div>
  );
}

export function MenuDivider() {
  return <div className="menu-divider" role="separator" />;
}
