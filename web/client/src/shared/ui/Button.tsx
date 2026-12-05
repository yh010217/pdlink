import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { IconCheck } from './icons';

export type ButtonVariant =
  | 'outline'
  | 'ghost'
  | 'brand'
  | 'selected'
  | 'danger'
  | 'danger-solid'
  | 'text';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  outline: '',
  ghost: 'btn--ghost',
  brand: 'btn--brand',
  selected: 'btn--selected',
  danger: 'btn--danger',
  'danger-solid': 'btn--danger-solid',
  text: 'btn--text',
};

/** DESIGN.md §3 버튼 규칙을 따르는 공용 버튼 */
export function Button({
  variant = 'outline',
  size = 'md',
  icon,
  type = 'button',
  className = '',
  children,
  ref,
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    VARIANT_CLASS[variant],
    size === 'sm' && 'btn--small',
    icon && 'btn--has-icon',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** 아이콘 전용 버튼은 반드시 접근 가능한 이름을 제공한다 */
  'aria-label': string;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  danger?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function IconButton({
  size = 'md',
  active = false,
  danger = false,
  type = 'button',
  className = '',
  ref,
  ...rest
}: IconButtonProps) {
  const classes = [
    'icon-btn',
    size === 'sm' && 'icon-btn--sm',
    size === 'lg' && 'icon-btn--lg',
    active && 'icon-btn--active',
    danger && 'icon-btn--danger',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <button ref={ref} type={type} className={classes} {...rest} />;
}

/** 복사 → 체크 등 상태 변화 시 blur + scale 전환을 제공하는 아이콘 래퍼 */
export function SwapIcon({
  active,
  base,
  alt,
  size = 16,
}: {
  active: boolean;
  base: ReactNode;
  alt?: ReactNode;
  size?: number;
}) {
  return (
    <span className={`swap-icon${active ? ' swap-icon--active' : ''}`} aria-hidden="true">
      <span className="swap-icon__layer swap-icon__layer--base">{base}</span>
      <span className="swap-icon__layer swap-icon__layer--alt">
        {alt ?? <IconCheck size={size} />}
      </span>
    </span>
  );
}
