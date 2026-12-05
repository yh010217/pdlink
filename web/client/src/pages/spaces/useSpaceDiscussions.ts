import { useEffect, useState } from 'react';
import { fetchSpaceDiscussions, type SpaceDiscussion } from '@/entities/space';
import { errorMessage } from '@/shared/api';

export function useSpaceDiscussions(spaceId: string, revision: number | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    attempt: number;
    revision: number;
    threads?: SpaceDiscussion[];
    error?: string;
  }>();

  useEffect(() => {
    if (revision == null) return;
    const request = new AbortController();
    fetchSpaceDiscussions(spaceId, request.signal)
      .then((threads) => {
        if (!request.signal.aborted) setResult({ attempt, revision, threads });
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setResult({ attempt, revision, error: errorMessage(error) });
      });
    return () => request.abort();
  }, [spaceId, revision, attempt]);

  const current = result?.attempt === attempt && result.revision === revision;
  return {
    threads: result?.threads,
    error: current ? result.error : undefined,
    loading: !current,
    refresh: () => setAttempt((value) => value + 1),
  };
}
