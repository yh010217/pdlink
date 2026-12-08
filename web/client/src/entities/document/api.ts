import { apiJson, apiRequest, apiUpload } from '@/shared/api';

export interface DocumentSummary {
  docId: string;
  title: string;
  totalPages: number;
  specCount: number;
  thumbnailUrl: string | null;
  updatedAt: string;
}

export interface DocumentPage {
  pageNumber: number;
  /** 서명된 URL (만료 있음). <img>에 그대로 사용 */
  imageUrl: string;
  width: number;
  height: number;
}

export interface DocumentDetail {
  docId: string;
  title: string;
  totalPages: number;
  pages: DocumentPage[];
  createdAt: string;
  updatedAt: string;
}

export function fetchDocuments(signal?: AbortSignal): Promise<DocumentSummary[]> {
  return apiRequest<DocumentSummary[]>('/documents', { signal });
}

export function fetchDocument(docId: string, signal?: AbortSignal): Promise<DocumentDetail> {
  return apiRequest<DocumentDetail>(`/documents/${docId}`, { signal });
}

/** 파일 순서 = 페이지 순서. 이미지·PDF 섞어도 된다. */
export function createDocument(
  title: string,
  files: File[],
  onProgress?: (ratio: number) => void,
): Promise<DocumentDetail> {
  const form = new FormData();
  form.append('title', title);
  files.forEach((file) => form.append('files', file));
  return apiUpload<DocumentDetail>('/documents', form, onProgress);
}

/** 맨 뒤에 페이지 추가. */
export function addPages(
  docId: string,
  files: File[],
  onProgress?: (ratio: number) => void,
): Promise<DocumentDetail> {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  return apiUpload<DocumentDetail>(`/documents/${docId}/pages`, form, onProgress);
}

export function renameDocument(docId: string, title: string): Promise<DocumentDetail> {
  return apiJson<DocumentDetail>('PATCH', `/documents/${docId}`, { title });
}

export function deleteDocument(docId: string): Promise<void> {
  return apiRequest<void>(`/documents/${docId}`, { method: 'DELETE' });
}
