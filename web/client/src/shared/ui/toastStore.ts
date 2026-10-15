/** 화면 하단에 잠깐 뜨는 알림. 어디서든 toast('복사했습니다') 로 호출. */

export interface ToastItem {
  id: number;
  message: string;
  kind: 'info' | 'error';
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function toast(message: string, kind: ToastItem['kind'] = 'info') {
  const id = nextId++;
  items = [...items, { id, message, kind }];
  emit();
  window.setTimeout(() => {
    items = items.filter((item) => item.id !== id);
    emit();
  }, 2500);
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
