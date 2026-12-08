import { useEffect } from 'react';
import type { DocumentProcessingStatus } from './api';

export function isDocumentProcessing(status?: DocumentProcessingStatus): boolean {
  return status === 'PENDING' || status === 'PROCESSING';
}

/** 상태 확인 요청이 끝난 뒤 다음 조회를 예약해 느린 요청이 겹치지 않게 한다. */
export function useDocumentPolling(active: boolean, refresh: (signal: AbortSignal) => Promise<void>) {
  useEffect(() => {
    if (!active) return;

    const request = new AbortController();
    const schedule = () => {
      if (request.signal.aborted) return;
      timer = window.setTimeout(async () => {
        await refresh(request.signal);
        schedule();
      }, 3000);
    };
    let timer: number;
    schedule();
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [active, refresh]);
}
