import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  deleteDocument,
  fetchDocuments,
  renameDocument,
  type DocumentSummary,
} from '@/entities/document';
import { UploadDocumentForm } from '@/features/upload-document';
import { DocumentCodeLinksDialog } from '@/features/view-code-links';
import { errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import { IconCode, IconGlobe, IconPlus, IconSearch, toast } from '@/shared/ui';

/** 문서 목록 + 새 문서 업로드 (T1-05, 카드 개편 T1-17). */
export function DocumentListPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [codeDoc, setCodeDoc] = useState<DocumentSummary | null>(null);

  const load = useCallback(() => {
    fetchDocuments()
      .then((list) => {
        setDocuments(list);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(load, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (documents ?? []).filter(
      (d) => !q || d.title.toLowerCase().includes(q) || d.docId.toLowerCase() === q,
    );
  }, [documents, query]);

  const handleRename = async (doc: DocumentSummary) => {
    const title = window.prompt('새 문서 제목', doc.title)?.trim();
    if (!title || title === doc.title) return;
    try {
      await renameDocument(doc.docId, title);
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const handleDelete = async (doc: DocumentSummary) => {
    const warning =
      doc.specCount > 0
        ? `\n\n핀 ${doc.specCount}개가 있습니다. 코드 주석이 이 문서의 핀을 참조하고 있을 수 있습니다.`
        : '';
    if (!window.confirm(`"${doc.title}" 문서를 삭제할까요?${warning}`)) return;
    try {
      await deleteDocument(doc.docId);
      toast('문서를 삭제했습니다.');
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const total = documents?.length ?? 0;

  return (
    <section className="doc-list-page">
      <div className="page-head">
        <div className="page-heading">
          <h1>문서</h1>
          {documents !== null && (
            <p className="muted">
              {query.trim() ? `${total}개 중 ${visible.length}개` : `총 ${total}개의 문서`}
            </p>
          )}
        </div>
        <div className="page-actions">
          <label className="search-field page-search">
            <IconSearch size={16} />
            <input
              placeholder="제목 또는 DOC-n 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="문서 검색"
            />
          </label>
          <button
            type="button"
            className={`btn${showUpload ? ' btn--selected' : ''}`}
            onClick={() => setShowUpload((v) => !v)}
            aria-expanded={showUpload}
          >
            {showUpload ? (
              '닫기'
            ) : (
              <>
                <IconPlus size={16} /> 새 문서
              </>
            )}
          </button>
        </div>
      </div>

      {showUpload && (
        <div className="panel">
          <UploadDocumentForm onCreated={(doc) => navigate(`/docs/${doc.docId}`)} />
        </div>
      )}

      {error && <p className="form-error">{error}</p>}
      {documents === null && !error && <p className="muted">불러오는 중…</p>}
      {documents !== null && visible.length === 0 && (
        <p className="muted">
          {query ? '검색 결과가 없습니다.' : '문서가 없습니다. 새 문서를 올려보세요.'}
        </p>
      )}

      <ul className="doc-grid">
        {visible.map((doc) => (
          <li key={doc.docId} className="doc-card">
            <Link to={`/docs/${doc.docId}`} className="doc-card-link">
              <div className="doc-card-thumb">
                {doc.thumbnailUrl ? (
                  <img src={doc.thumbnailUrl} alt="" loading="lazy" />
                ) : (
                  <span>페이지 없음</span>
                )}
              </div>
              <div className="doc-card-body">
                <span className="doc-id">{doc.docId}</span>
                <strong className="doc-card-title" title={doc.title}>
                  {doc.title}
                </strong>
                <span className="muted">
                  {doc.totalPages}페이지 · 핀 {doc.specCount}
                </span>
                <span className="muted">{formatDateTime(doc.updatedAt)}</span>
              </div>
            </Link>
            {/* 접근 권한 관리는 아직 없음 → 실제 상태(로그인한 모든 사용자 열람)만 표시. 권한 기능은 T1-18 */}
            <div className="doc-card-access" title="로그인한 모든 사용자가 보고 편집할 수 있습니다">
              <IconGlobe size={14} />
              전체 공개
            </div>
            <div className="doc-card-actions">
              <button
                type="button"
                className="btn btn--small"
                onClick={() => setCodeDoc(doc)}
                disabled={doc.specCount === 0}
                title={doc.specCount === 0 ? '핀이 없습니다' : '핀에 연결된 코드 보기'}
              >
                <IconCode size={14} /> 코드 확인
              </button>
              <span className="spacer" />
              <button
                type="button"
                className="btn btn--small btn--ghost"
                onClick={() => handleRename(doc)}
              >
                이름 변경
              </button>
              <button
                type="button"
                className="btn btn--small btn--ghost btn--danger"
                onClick={() => handleDelete(doc)}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>

      {codeDoc && (
        <DocumentCodeLinksDialog
          docId={codeDoc.docId}
          title={codeDoc.title}
          onClose={() => setCodeDoc(null)}
        />
      )}
    </section>
  );
}
