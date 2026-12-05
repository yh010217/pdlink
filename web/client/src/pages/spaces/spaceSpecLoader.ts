import { createContext } from 'react';
import { fetchSpec, type SpecDetail } from '@/entities/spec';

export type SpecLoader = (specId: string) => Promise<SpecDetail>;
export const SpecLoaderContext = createContext<SpecLoader>(fetchSpec);
const SPEC_CACHE_MS = 30_000;

export function createSpecLoader(): SpecLoader {
  const cache = new Map<string, { promise: Promise<SpecDetail>; expires: number }>();
  return (specId) => {
    const cached = cache.get(specId);
    if (cached && cached.expires > Date.now()) return cached.promise;
    const promise = fetchSpec(specId).catch((error: unknown) => {
      if (cache.get(specId)?.promise === promise) cache.delete(specId);
      throw error;
    });
    cache.set(specId, { promise, expires: Date.now() + SPEC_CACHE_MS });
    return promise;
  };
}
