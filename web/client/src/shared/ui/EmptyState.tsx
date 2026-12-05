import type { ReactNode } from 'react';
import { IconAlertCircle, IconCheckCircle, IconLoader } from './icons';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

/** 빈 화면·검색 결과 없음 안내 (아이콘 + 제목 + 설명 + 선택 액션) */
export function EmptyState({ icon, title, description, action, compact = false }: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      {icon && <div className="empty-state-icon">{icon}</div>}
      <p className="empty-state-title">{title}</p>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = '불러오는 중…',
  centered = false,
}: {
  label?: string;
  centered?: boolean;
}) {
  return (
    <div
      className={`loading-state${centered ? ' loading-state--centered' : ''}`}
      role="status"
      aria-live="polite"
    >
      <IconLoader size={16} />
      <span>{label}</span>
    </div>
  );
}

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** 색상에만 의존하지 않는 상태 배지 (아이콘/도트 + 텍스트) */
export function StatusBadge({
  tone = 'neutral',
  loading = false,
  children,
}: {
  tone?: StatusTone;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`status status--${tone}`}>
      {loading ? (
        <IconLoader size={12} />
      ) : tone === 'success' ? (
        <IconCheckCircle size={12} />
      ) : tone === 'danger' ? (
        <IconAlertCircle size={12} />
      ) : (
        <span className="status-dot" aria-hidden="true" />
      )}
      {children}
    </span>
  );
}

/** 공용 폼/화면 오류 알림 배너 */
export function FormError({ message }: { message: string }) {
  return (
    <p className="form-error" role="alert">
      <IconAlertCircle size={16} />
      <span>{message}</span>
    </p>
  );
}
