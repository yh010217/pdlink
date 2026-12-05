import { apiJson, apiRequest } from '@/shared/api';

export {
  createSpaceDiscussion,
  deleteSpaceComment,
  editSpaceComment,
  fetchSpaceDiscussions,
  replyToSpaceDiscussion,
  resolveSpaceDiscussion,
  type SpaceComment,
  type SpaceDiscussion,
} from './discussions';

export type SpecRole = 'REFERENCE' | 'IMPLEMENTATION';

export type SpaceBlockType =
  'PARAGRAPH' | 'HEADING' | 'BULLET' | 'NUMBERED' | 'CODE' | 'SPEC' | 'MARKDOWN';

export interface SpaceBlock {
  id: string;
  type: SpaceBlockType;
  text: string;
  level?: number | null;
  start?: number | null;
  language?: string | null;
  label?: string | null;
}

export interface SpaceSummary {
  id: string;
  title: string;
}

export interface SpaceInput {
  title: string;
  blocks: SpaceBlock[];
  roles: { specId: string; role: SpecRole }[];
  revision?: number;
}

export interface Space extends SpaceSummary, SpaceInput {
  body: string;
  revision: number;
}

export interface SpaceBacklink extends SpaceSummary {
  role: SpecRole;
}

export const fetchSpaces = (signal: AbortSignal) =>
  apiRequest<SpaceSummary[]>('/spaces', { signal });
export const fetchSpace = (id: string, signal: AbortSignal) =>
  apiRequest<Space>(`/spaces/${id}`, { signal });
export const createSpace = (input: SpaceInput) => apiJson<Space>('POST', '/spaces', input);
export const updateSpace = (id: string, input: SpaceInput) =>
  apiJson<Space>('PUT', `/spaces/${id}`, input);
export const parseSpaceMarkdown = (markdown: string) =>
  apiJson<SpaceBlock[]>('POST', '/spaces/parse-markdown', { markdown });
export const fetchFavoriteSpaces = (signal: AbortSignal) =>
  apiRequest<SpaceSummary[]>('/spaces/favorites', { signal });
export const addFavoriteSpace = (id: string) =>
  apiRequest<SpaceSummary>(`/spaces/${id}/favorite`, { method: 'PUT' });
export const removeFavoriteSpace = (id: string) =>
  apiRequest<void>(`/spaces/${id}/favorite`, { method: 'DELETE' });
export const fetchSpecSpaces = (specId: string, signal: AbortSignal) =>
  apiRequest<SpaceBacklink[]>(`/specs/${specId}/spaces`, { signal });
