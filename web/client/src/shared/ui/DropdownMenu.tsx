import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { IconMore } from './icons';

interface DropdownMenuProps {
  /** 버튼의 접근 가능한 이름 (예: "문서 메뉴") */
  label: string;
  children: ReactNode;
  icon?: ReactNode;
  align?: 'start' | 'end';
  trigger?: Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'draggable' | 'onDragStart' | 'onDragEnd'
  >;
}

interface MenuCoords {
  top: number;
  left: number;
  above: boolean;
}

const MENU_WIDTH = 236;
const VIEWPORT_MARGIN = 12;
const TRIGGER_GAP = 6;

/**
 * `⋯` 버튼 + 펼침 메뉴 (Portal 렌더링 + 뷰포트 경계 자동 보정).
 * 바깥 클릭·Esc·스크롤·항목 선택 시 닫히며, 화살표/Home/End 키보드 탐색을 지원한다.
 */
export function DropdownMenu({ label, children, icon, align = 'end', trigger }: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const pop = popRef.current;
    if (!trigger) return;

    const place = () => {
      const rect = trigger.getBoundingClientRect();
      const popWidth = pop?.offsetWidth || MENU_WIDTH;
      const popHeight = pop?.offsetHeight || 180;

      const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN;
      const spaceAbove = rect.top - VIEWPORT_MARGIN;
      const above = spaceBelow < popHeight && spaceAbove > spaceBelow;

      const top = Math.max(
        VIEWPORT_MARGIN,
        above
          ? rect.top - TRIGGER_GAP - popHeight
          : Math.min(window.innerHeight - VIEWPORT_MARGIN - popHeight, rect.bottom + TRIGGER_GAP),
      );
      const left = Math.max(
        VIEWPORT_MARGIN,
        Math.min(
          align === 'start' ? rect.left : rect.right - popWidth,
          window.innerWidth - VIEWPORT_MARGIN - popWidth,
        ),
      );
      setCoords({ top, left, above });
    };

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [align, open]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      popRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    });
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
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
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="menu">
      <button
        {...trigger}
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
        {icon ?? <IconMore size={20} />}
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            id={menuId}
            className={`menu-pop${coords?.above ? ' menu-pop--above' : ''}`}
            data-align={align}
            style={
              coords
                ? { top: `${coords.top}px`, left: `${coords.left}px` }
                : { top: '-9999px', left: '-9999px' }
            }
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
          </div>,
          document.body,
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
