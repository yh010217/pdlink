import { apiJson, apiRequest } from '@/shared/api';

/** 페이지 이미지 기준 0~1 비율. (x1,y1)=좌상단, (x2,y2)=우하단 */
export interface SpecPosition {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** 문서 내 핀 목록 항목. */
export interface Spec {
  specId: string;
  pageNumber: number;
  name: string;
  description: string | null;
  position: SpecPosition;
  viewerUrl: string;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/specs/{specId} 계약 응답 (Step 2/3 공용). */
export interface SpecDetail {
  specId: string;
  name: string;
  description: string | null;
  document: {
    docId: string;
    title: string;
    pageNumber: number;
    totalPages: number;
    pageImageUrl: string | null;
  };
  position: SpecPosition;
  viewerUrl: string;
  deleted: boolean;
}

export interface SpecSearchHit {
  specId: string;
  name: string;
  documentTitle: string;
}

export interface CreateSpecInput {
  pageNumber: number;
  name: string;
  description?: string;
  position: SpecPosition;
}

/** 보낸 필드만 수정. description을 지우려면 '' */
export interface UpdateSpecInput {
  name?: string;
  description?: string;
  position?: SpecPosition;
}

/** 스펙을 참조하는 코드 한 곳 (Step 3 GitLab 스캔 결과). url = GitLab 파일·줄 */
export interface SpecCodeLink {
  projectPath: string;
  filePath: string;
  lineNumber: number;
  commitSha: string;
  lineText: string;
  url: string;
  scannedAt: string;
}

export function fetchSpecLinks(specId: string): Promise<SpecCodeLink[]> {
  return apiRequest<SpecCodeLink[]>(`/specs/${specId}/links`);
}

export function fetchSpecs(docId: string, signal?: AbortSignal): Promise<Spec[]> {
  return apiRequest<Spec[]>(`/documents/${docId}/specs`, { signal });
}

export function fetchSpec(specId: string, signal?: AbortSignal): Promise<SpecDetail> {
  return apiRequest<SpecDetail>(`/specs/${specId}`, { signal });
}

export function searchSpecs(query: string, signal: AbortSignal): Promise<SpecSearchHit[]> {
  return apiRequest<SpecSearchHit[]>(`/specs/search?${new URLSearchParams({ query })}`, { signal });
}

export function createSpec(docId: string, input: CreateSpecInput): Promise<SpecDetail> {
  return apiJson<SpecDetail>('POST', `/documents/${docId}/specs`, input);
}

export function updateSpec(specId: string, input: UpdateSpecInput): Promise<SpecDetail> {
  return apiJson<SpecDetail>('PATCH', `/specs/${specId}`, input);
}

export function deleteSpec(specId: string): Promise<void> {
  return apiRequest<void>(`/specs/${specId}`, { method: 'DELETE' });
}
