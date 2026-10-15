/** 서버 시각(서비스 기준 시간대의 LocalDateTime 문자열)을 'YYYY-MM-DD HH:mm'으로. */
export function formatDateTime(value: string): string {
  return value.replace('T', ' ').slice(0, 16);
}

/** 파일명에서 확장자 제거. */
export function stripExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

/** 입력 중(input/textarea/contenteditable)이면 단축키를 처리하지 않기 위한 검사. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}
