/** 업로드 가능한 파일 (실제 형식 검사는 서버가 파일 내용으로 한다). */

const PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

/** <input type="file" accept> 값 */
export const UPLOAD_ACCEPT = `image/png,image/jpeg,image/gif,image/webp,application/pdf,${PPTX_TYPE},.pptx`;

export type UploadKind = 'image' | 'pdf' | 'pptx';

export function uploadKind(file: File): UploadKind | null {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type === PPTX_TYPE || file.name.toLowerCase().endsWith('.pptx')) return 'pptx';
  return null;
}

export function filterUploadable(files: File[]): File[] {
  return files.filter((file) => uploadKind(file) !== null);
}
