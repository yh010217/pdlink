import { apiJson, apiRequest } from '@/shared/api';

export interface SpaceComment {
  id: string;
  author: string | null;
  mine: boolean;
  body: string;
  createdAt: string;
  edited: boolean;
  deleted: boolean;
}

export interface SpaceDiscussion {
  id: string;
  blockId: string | null;
  anchorExcerpt: string | null;
  detached: boolean;
  resolved: boolean;
  comments: SpaceComment[];
}

const discussions = (spaceId: string) => `/spaces/${spaceId}/discussions`;
const thread = (spaceId: string, id: string) => `${discussions(spaceId)}/${id}`;
const comment = (spaceId: string, id: string, commentId: string) =>
  `${thread(spaceId, id)}/comments/${commentId}`;

export const fetchSpaceDiscussions = (spaceId: string, signal: AbortSignal) =>
  apiRequest<SpaceDiscussion[]>(discussions(spaceId), { signal });

export const createSpaceDiscussion = (spaceId: string, blockId: string | null, body: string) =>
  apiJson<{ id: string }>('POST', discussions(spaceId), { blockId, body });

export const replyToSpaceDiscussion = (spaceId: string, id: string, body: string) =>
  apiJson<void>('POST', `${thread(spaceId, id)}/comments`, { body });

export const resolveSpaceDiscussion = (spaceId: string, id: string, resolved: boolean) =>
  apiJson<void>('PATCH', thread(spaceId, id), { resolved });

export const editSpaceComment = (spaceId: string, id: string, commentId: string, body: string) =>
  apiJson<void>('PATCH', comment(spaceId, id, commentId), { body });

export const deleteSpaceComment = (spaceId: string, id: string, commentId: string) =>
  apiRequest<void>(comment(spaceId, id, commentId), { method: 'DELETE' });
