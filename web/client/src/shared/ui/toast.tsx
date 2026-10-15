import { useSyncExternalStore } from 'react';
import { getToasts, subscribeToasts } from './toastStore';

/** app 레이아웃에 한 번만 둔다. 알림은 toast('...')로 띄운다. */
export function Toaster() {
  const current = useSyncExternalStore(subscribeToasts, getToasts);
  return (
    <div className="toaster" aria-live="polite">
      {current.map((item) => (
        <div key={item.id} className={`toast toast--${item.kind}`}>
          {item.message}
        </div>
      ))}
    </div>
  );
}
