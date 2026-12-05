import { useState } from 'react';
import { addPages, type DocumentDetail } from '@/entities/document';
import { errorMessage } from '@/shared/api';
import { usePasteFiles } from '@/shared/lib';
import { ConfirmDialog, IconFilePlus, toast } from '@/shared/ui';
import { filterUploadable, UPLOAD_ACCEPT } from './uploadFiles';

interface AddPagesButtonProps {
  docId: string;
  onAdded: (document: DocumentDetail) => void;
  /** 뷰어에서 Ctrl+V 붙여넣기로도 추가 (다이얼로그가 열려 있을 땐 끈다) */
  pasteEnabled?: boolean;
  /** 버튼 클래스 (기본 `btn`) */
  className?: string;
}

/** 문서 맨 뒤에 페이지 추가 (C-10: 추가만 가능). 버튼 또는 Ctrl+V. */
export function AddPagesButton({
  docId,
  onAdded,
  pasteEnabled = true,
  className = 'btn',
}: AddPagesButtonProps) {
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const requestUpload = (files: File[]) => {
    const accepted = filterUploadable(files);
    if (accepted.length === 0 || progress !== null) return;
    setPendingFiles(accepted);
  };

  const confirmUpload = async () => {
    if (!pendingFiles || progress !== null) return;
    const filesToUpload = pendingFiles;
    setPendingFiles(null);
    setProgress(0);
    try {
      const updated = await addPages(docId, filesToUpload, setProgress);
      toast('페이지를 추가했습니다.', 'success');
      onAdded(updated);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setProgress(null);
    }
  };

  usePasteFiles(requestUpload, pasteEnabled && pendingFiles === null);

  return (
    <>
      <label
        className={`${className} btn--has-icon${progress !== null ? ' btn--disabled' : ''}`}
        title="이미지/PDF/PPTX 선택 또는 Ctrl+V"
      >
        {progress === null && <IconFilePlus size={15} />}
        {progress === null ? '페이지 추가' : `추가 중 ${Math.round(progress * 100)}%`}
        <input
          type="file"
          accept={UPLOAD_ACCEPT}
          multiple
          hidden
          disabled={progress !== null}
          onChange={(e) => {
            requestUpload(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
      </label>

      {pendingFiles && (
        <ConfirmDialog
          title="페이지를 추가할까요?"
          message={`선택한 ${pendingFiles.length}개 파일을 문서 맨 뒤에 새 페이지로 추가합니다.`}
          confirmLabel="페이지 추가"
          onConfirm={() => void confirmUpload()}
          onCancel={() => setPendingFiles(null)}
        />
      )}
    </>
  );
}
