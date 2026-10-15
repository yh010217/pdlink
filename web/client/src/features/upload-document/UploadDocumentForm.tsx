import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { createDocument, type DocumentDetail } from '@/entities/document';
import { errorMessage } from '@/shared/api';
import { stripExtension, usePasteFiles } from '@/shared/lib';
import { filterUploadable, UPLOAD_ACCEPT, uploadKind } from './uploadFiles';

interface SelectedFile {
  id: string;
  file: File;
  /** 이미지 미리보기 URL. PDF/PPTX는 null */
  previewUrl: string | null;
}

interface UploadDocumentFormProps {
  onCreated: (document: DocumentDetail) => void;
}

/**
 * 새 문서 업로드 (T1-05). 파일 선택 / 드래그앤드롭 / Ctrl+V 붙여넣기 → 순서 조정 → 업로드.
 * 파일 순서 = 페이지 순서. PDF·PPTX는 서버에서 페이지별 이미지로 변환된다.
 */
export function UploadDocumentForm({ onCreated }: UploadDocumentFormProps) {
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (incoming: File[]) => {
    const accepted = filterUploadable(incoming);
    if (accepted.length === 0) return;
    setFiles((prev) => [
      ...prev,
      ...accepted.map((file) => ({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })),
    ]);
    if (!titleTouched && !title) setTitle(stripExtension(accepted[0].name));
  };

  usePasteFiles(addFiles, progress === null);

  // 언마운트 시 미리보기 URL 해제 (최신 목록 기준)
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  });
  useEffect(() => {
    return () => filesRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
  }, []);

  const remove = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const move = (index: number, delta: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setError('파일을 추가하세요.');
      return;
    }
    setError(null);
    setProgress(0);
    try {
      const created = await createDocument(
        title.trim() || stripExtension(files[0].file.name),
        files.map((f) => f.file),
        setProgress,
      );
      onCreated(created);
    } catch (err) {
      setError(errorMessage(err));
      setProgress(null);
    }
  };

  const uploading = progress !== null;

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <div
        className={`dropzone${dragOver ? ' dropzone--over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <p>
          이미지·PDF·PPTX를 끌어다 놓거나 <strong>Ctrl+V</strong>로 스크린샷을 붙여넣으세요.
        </p>
        <label className="btn">
          파일 선택
          <input
            type="file"
            accept={UPLOAD_ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              addFiles(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {files.length > 0 && (
        <ol className="upload-files">
          {files.map((f, index) => (
            <li key={f.id} className="upload-file">
              <span className="upload-file-order">{index + 1}</span>
              {f.previewUrl ? (
                <img src={f.previewUrl} alt="" className="upload-file-preview" />
              ) : (
                <span className="upload-file-preview upload-file-preview--doc">
                  {uploadKind(f.file)?.toUpperCase()}
                </span>
              )}
              <span className="upload-file-name" title={f.file.name}>
                {f.file.name}
              </span>
              <span className="upload-file-actions">
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => move(index, -1)}
                  disabled={uploading || index === 0}
                  aria-label="앞으로"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => move(index, 1)}
                  disabled={uploading || index === files.length - 1}
                  aria-label="뒤로"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => remove(f.id)}
                  disabled={uploading}
                  aria-label="제거"
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="upload-submit">
        <input
          className="upload-title"
          placeholder="문서 제목 (기본: 첫 파일명)"
          value={title}
          maxLength={200}
          onChange={(e) => {
            setTitle(e.target.value);
            setTitleTouched(true);
          }}
          disabled={uploading}
        />
        <button
          type="submit"
          className="btn btn--primary"
          disabled={uploading || files.length === 0}
        >
          {uploading
            ? `업로드 중 ${Math.round((progress ?? 0) * 100)}%`
            : `문서 만들기 (${files.length})`}
        </button>
      </div>
      {uploading && progress === 1 && (
        <p className="muted">서버에서 페이지를 처리하는 중… (PDF는 시간이 걸릴 수 있음)</p>
      )}
      {error && <p className="form-error">{error}</p>}
    </form>
  );
}
