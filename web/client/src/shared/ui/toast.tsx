import { useSyncExternalStore } from 'react';
import { IconAlertCircle, IconCheckCircle, IconClose } from './icons';
import { dismissToast, getToasts, subscribeToasts } from './toastStore';

/** app 레이아웃에 한 번만 둔다. 알림은 toast('...')로 띄운다. */
export function Toaster() {
  const current = useSyncExternalStore(subscribeToasts, getToasts);
  return (
    <div className="toaster" aria-live="polite">
      {current.map((item) => (
        <div
          key={item.id}
          className={`toast toast--${item.kind}`}
          role={item.kind === 'error' ? 'alert' : 'status'}
        >
          {item.kind === 'error' && <IconAlertCircle size={16} />}
          {item.kind === 'success' && <IconCheckCircle size={16} />}
          <span>{item.message}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="알림 닫기"
            onClick={() => dismissToast(item.id)}
          >
            <IconClose size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
