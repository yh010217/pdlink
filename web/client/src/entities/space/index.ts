import { apiJson, apiRequest } from '@/shared/api';

export type SpecRole = 'REFERENCE' | 'IMPLEMENTATION';

export interface SpaceSummary {
  id: string;
  title: string;
}

export interface SpaceInput {
  title: string;
  body: string;
  roles: { specId: string; role: SpecRole }[];
  revision?: number;
}

export interface Space extends SpaceSummary, SpaceInput {
  revision: number;
}

export interface SpaceBacklink extends SpaceSummary {
  role: SpecRole;
}

export const fetchSpaces = (signal: AbortSignal) => apiRequest<SpaceSummary[]>('/spaces', { signal });
export const fetchSpace = (id: string, signal: AbortSignal) => apiRequest<Space>(`/spaces/${id}`, { signal });
export const createSpace = (input: SpaceInput) => apiJson<Space>('POST', '/spaces', input);
export const updateSpace = (id: string, input: SpaceInput) => apiJson<Space>('PUT', `/spaces/${id}`, input);
export const fetchSpecSpaces = (specId: string, signal: AbortSignal) =>
  apiRequest<SpaceBacklink[]>(`/specs/${specId}/spaces`, { signal });
