import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  deleteDocument,
  fetchDocuments,
  renameDocument,
  type DocumentSummary,
} from '@/entities/document';
import { UploadDocumentForm } from '@/features/upload-document';
import { errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import { toast } from '@/shared/ui';

/** 문서 목록 + 새 문서 업로드 (T1-05). */
export function DocumentListPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);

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

  return (
    <section className="doc-list-page">
      <div className="page-head">
        <h1>문서</h1>
        <input
          className="search"
          placeholder="제목 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className={`btn${showUpload ? ' btn--selected' : ''}`}
          onClick={() => setShowUpload((v) => !v)}
          aria-expanded={showUpload}
        >
          {showUpload ? '닫기' : '+ 새 문서'}
        </button>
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
                <strong className="doc-card-title">{doc.title}</strong>
                <span className="muted">
                  {doc.docId} · {doc.totalPages}페이지 · 핀 {doc.specCount}
                </span>
                <span className="muted">{formatDateTime(doc.updatedAt)}</span>
              </div>
            </Link>
            <div className="doc-card-actions">
              <button type="button" className="btn btn--small" onClick={() => handleRename(doc)}>
                이름 변경
              </button>
              <button
                type="button"
                className="btn btn--small btn--danger"
                onClick={() => handleDelete(doc)}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
