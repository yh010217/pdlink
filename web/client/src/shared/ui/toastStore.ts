/** 화면 하단에 잠깐 뜨는 알림. 어디서든 toast('복사했습니다') 로 호출. */

export interface ToastItem {
  id: number;
  message: string;
  kind: 'info' | 'success' | 'error';
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, number>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timers.delete(id);
  }
  if (!items.some((item) => item.id === id)) return;
  items = items.filter((item) => item.id !== id);
  emit();
}

export function toast(message: string, kind: ToastItem['kind'] = 'info') {
  const id = nextId++;
  items = [...items.slice(-3), { id, message, kind }];
  emit();
  const duration = kind === 'error' ? 4000 : 2600;
  const timer = window.setTimeout(() => dismissToast(id), duration);
  timers.set(id, timer);
}

export function getToasts(): ToastItem[] {
  return items;
}

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
