import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  deleteDocument,
  fetchDocuments,
  isDocumentProcessing,
  renameDocument,
  useDocumentPolling,
  type DocumentSummary,
} from '@/entities/document';
import { UploadDocumentForm } from '@/features/upload-document';
import { DocumentCodeLinksDialog } from '@/features/view-code-links';
import { errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import {
  Button,
  ConfirmDialog,
  DropdownMenu,
  EmptyState,
  FormError,
  IconClock,
  IconClose,
  IconCode,
  IconDocument,
  IconEdit,
  IconGlobe,
  IconPlus,
  IconSearch,
  IconTrash,
  MenuDivider,
  MenuInfo,
  MenuItem,
  PromptDialog,
  SearchField,
  toast,
} from '@/shared/ui';

/** 문서 목록 + 새 문서 업로드 (T1-05, 카드 개편 T1-17). */
export function DocumentListPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [codeDoc, setCodeDoc] = useState<DocumentSummary | null>(null);
  const [renamingDoc, setRenamingDoc] = useState<DocumentSummary | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentSummary | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const requestId = useRef(0);

  const load = useCallback(async (signal: AbortSignal) => {
    const id = ++requestId.current;
    try {
      const list = await fetchDocuments(signal);
      if (signal.aborted || id !== requestId.current) return;
      setDocuments(list);
      setError(null);
    } catch (err) {
      if (!signal.aborted && id === requestId.current) setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    const request = new AbortController();
    void load(request.signal);
    return () => request.abort();
  }, [load, revision]);
  const processing = documents?.some((doc) => isDocumentProcessing(doc.processingStatus)) ?? false;
  useDocumentPolling(processing, load);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (documents ?? []).filter(
      (d) => !q || d.title.toLowerCase().includes(q) || d.docId.toLowerCase() === q,
    );
  }, [documents, query]);

  const confirmRename = async (title: string) => {
    if (!renamingDoc) return;
    if (title === renamingDoc.title) {
      setRenamingDoc(null);
      return;
    }
    setActionBusy(true);
    try {
      await renameDocument(renamingDoc.docId, title);
      setRenamingDoc(null);
      toast('문서 이름을 변경했습니다.', 'success');
      setRevision((value) => value + 1);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingDoc) return;
    setActionBusy(true);
    try {
      await deleteDocument(deletingDoc.docId);
      setDeletingDoc(null);
      toast('문서를 삭제했습니다.', 'success');
      setRevision((value) => value + 1);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const total = documents?.length ?? 0;

  return (
    <section className="doc-list-page">
      <div className="page-head">
        <div className="page-heading">
          <h1>문서</h1>
          {documents !== null && (
            <p className="muted tabular-nums">
              {query.trim() ? `${total}개 중 ${visible.length}개` : `총 ${total}개의 문서`}
            </p>
          )}
        </div>
        <div className="page-actions">
          <SearchField
            className="page-search"
            placeholder="제목 또는 DOC-n 검색"
            value={query}
            onChange={setQuery}
            aria-label="문서 검색"
          />
          <Button
            variant={showUpload ? 'selected' : 'outline'}
            icon={showUpload ? <IconClose size={16} /> : <IconPlus size={16} />}
            onClick={() => setShowUpload((v) => !v)}
            aria-expanded={showUpload}
          >
            {showUpload ? '닫기' : '새 문서'}
          </Button>
        </div>
      </div>

      {showUpload && (
        <section className="panel doc-upload-panel" aria-labelledby="document-upload-heading">
          <h2 className="section-heading" id="document-upload-heading">
            문서 업로드
          </h2>
          <UploadDocumentForm onCreated={(doc) => navigate(`/docs/${doc.docId}`)} />
        </section>
      )}

      {error && <FormError message={error} />}

      {documents === null && !error && (
        <ul className="doc-grid" aria-label="문서 불러오는 중">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="doc-card doc-card-skeleton" aria-hidden="true">
              <div className="skeleton doc-card-skeleton-thumb" />
              <div className="doc-card-skeleton-body">
                <div className="skeleton" style={{ width: '64px', height: '20px' }} />
                <div className="skeleton" style={{ width: '78%', height: '22px' }} />
                <div className="skeleton" style={{ width: '44%', height: '16px' }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {documents !== null && visible.length === 0 && (
        <EmptyState
          icon={query.trim() ? <IconSearch size={20} /> : <IconDocument size={20} />}
          title={query.trim() ? '검색 결과가 없습니다' : '아직 등록된 문서가 없습니다'}
          description={
            query.trim()
              ? `"${query.trim()}"에 일치하는 문서가 없습니다. 다른 키워드나 DOC-n 번호로 검색해 보세요.`
              : '기획서 이미지, PDF 또는 PPTX를 올려 코드와 연결할 핀을 만들어 보세요.'
          }
          action={
            query.trim() ? (
              <Button onClick={() => setQuery('')}>검색 초기화</Button>
            ) : !showUpload ? (
              <Button icon={<IconPlus size={16} />} onClick={() => setShowUpload(true)}>
                새 문서 올리기
              </Button>
            ) : undefined
          }
        />
      )}

      {documents !== null && visible.length > 0 && (
        <ul className="doc-grid">
          {visible.map((doc) => (
            <li key={doc.docId} className="doc-card">
              <Link
                to={`/docs/${doc.docId}`}
                className="doc-card-link"
                aria-label={`${doc.title} 열기`}
              >
                <div className="doc-card-thumb">
                  {doc.thumbnailUrl ? (
                    <img src={doc.thumbnailUrl} alt="" loading="lazy" />
                  ) : doc.processingStatus === 'READY' ? (
                    <span>페이지 없음</span>
                  ) : (
                    <IconDocument size={24} aria-hidden="true" />
                  )}
                </div>
              </Link>
              <div className="doc-card-body">
                <div className="doc-card-heading">
                  <span className="doc-id">{doc.docId}</span>
                  <span className="spacer" />
                  <span
                    className="doc-card-access"
                    role="img"
                    aria-label="전체 공개: 로그인한 모든 사용자가 보고 편집할 수 있습니다"
                    title="전체 공개 · 로그인한 모든 사용자가 보고 편집할 수 있습니다"
                    tabIndex={0}
                  >
                    <IconGlobe size={18} />
                  </span>
                  <DropdownMenu label={`${doc.title} 더보기`}>
                    <MenuInfo icon={<IconClock size={16} />}>
                      <span>
                        수정일
                        <time dateTime={doc.updatedAt}>{formatDateTime(doc.updatedAt)}</time>
                      </span>
                    </MenuInfo>
                    <MenuDivider />
                    <MenuItem icon={<IconEdit size={16} />} onSelect={() => setRenamingDoc(doc)}>
                      이름 변경
                    </MenuItem>
                    <MenuItem
                      icon={<IconTrash size={16} />}
                      onSelect={() => setDeletingDoc(doc)}
                      danger
                    >
                      삭제
                    </MenuItem>
                  </DropdownMenu>
                </div>
                <Link to={`/docs/${doc.docId}`} className="doc-card-title" title={doc.title}>
                  {doc.title}
                </Link>
                <span className="muted doc-card-meta" aria-live="polite">
                  {doc.processingStatus === 'FAILED'
                    ? '페이지 준비 실패'
                    : isDocumentProcessing(doc.processingStatus)
                      ? '페이지 준비 중…'
                      : `${doc.totalPages}페이지 · 핀 ${doc.specCount}`}
                </span>
              </div>
              <div className="doc-card-actions">
                <button
                  type="button"
                  className="doc-card-code"
                  onClick={() => setCodeDoc(doc)}
                  disabled={doc.specCount === 0}
                  title={doc.specCount === 0 ? '핀이 없습니다' : '핀에 연결된 코드 보기'}
                >
                  <IconCode size={15} />
                  <span>코드 확인</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {codeDoc && (
        <DocumentCodeLinksDialog
          docId={codeDoc.docId}
          title={codeDoc.title}
          onClose={() => setCodeDoc(null)}
        />
      )}

      {renamingDoc && (
        <PromptDialog
          title="문서 이름 변경"
          label="새 문서 제목"
          initialValue={renamingDoc.title}
          busy={actionBusy}
          confirmLabel={actionBusy ? '저장 중…' : '변경'}
          onConfirm={(title) => void confirmRename(title)}
          onCancel={() => !actionBusy && setRenamingDoc(null)}
        />
      )}

      {deletingDoc && (
        <ConfirmDialog
          title="문서를 삭제할까요?"
          message={`"${deletingDoc.title}" (${deletingDoc.docId}) 문서를 삭제합니다.`}
          warning={
            deletingDoc.specCount > 0
              ? `이 문서에는 핀 ${deletingDoc.specCount}개가 있습니다. 코드 주석이 해당 핀을 참조하고 있을 수 있습니다.`
              : undefined
          }
          confirmLabel={actionBusy ? '삭제 중…' : '삭제'}
          danger
          busy={actionBusy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => !actionBusy && setDeletingDoc(null)}
        />
      )}
    </section>
  );
}
