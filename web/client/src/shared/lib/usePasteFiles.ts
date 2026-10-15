import { useEffect, useRef } from 'react';

/**
 * 페이지 어디서든 Ctrl+V로 붙여넣은 파일(스크린샷 등)을 받는다.
 * 입력창(input/textarea)에 텍스트를 붙여넣는 경우는 방해하지 않는다.
 */
export function usePasteFiles(onFiles: (files: File[]) => void, enabled = true) {
  const callback = useRef(onFiles);

  useEffect(() => {
    callback.current = onFiles;
  });

  useEffect(() => {
    if (!enabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length === 0) return;
      e.preventDefault();
      callback.current(files.map(nameScreenshot));
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [enabled]);
}

/** 클립보드 이미지는 이름이 'image.png'로 같아서 구분되게 시각을 붙인다. */
function nameScreenshot(file: File): File {
  if (file.name && file.name !== 'image.png') return file;
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const extension = file.type.split('/')[1] ?? 'png';
  return new File([file], `paste-${stamp}-${Math.random().toString(36).slice(2, 6)}.${extension}`, {
    type: file.type,
  });
}
