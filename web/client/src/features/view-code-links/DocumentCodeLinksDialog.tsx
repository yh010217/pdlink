import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { fetchSpecLinks, fetchSpecs, type Spec, type SpecCodeLink } from '@/entities/spec';
import { errorMessage } from '@/shared/api';
import { IconExternal, Modal } from '@/shared/ui';

interface DocumentCodeLinksDialogProps {
  docId: string;
  title: string;
  onClose: () => void;
}

interface Row {
  spec: Spec;
  /** null = 확인 중 */
  links: SpecCodeLink[] | null;
  failed: boolean;
}

/** 핀별 연결 코드 조회 동시 요청 수 */
const CONCURRENCY = 4;

/**
 * 문서 카드 "코드 확인" (T1-17): 문서의 핀마다 연결된 코드(Step 3 GitLab 스캔 결과)를 모아 보여 준다.
 * 문서 단위 API가 없어 핀별 API(`/specs/{id}/links`)를 나눠 부른다 → 문서 단위 API는 T1-19.
 */
export function DocumentCodeLinksDialog({ docId, title, onClose }: DocumentCodeLinksDialogProps) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyLinked, setOnlyLinked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const update = (specId: string, patch: Partial<Row>) => {
      if (cancelled) return;
      setRows((prev) =>
        prev ? prev.map((r) => (r.spec.specId === specId ? { ...r, ...patch } : r)) : prev,
      );
    };

    fetchSpecs(docId)
      .then((specs) => {
        if (cancelled) return;
        setRows(specs.map((spec) => ({ spec, links: null, failed: false })));
        const queue = [...specs];
        const worker = async () => {
          for (let spec = queue.shift(); spec; spec = queue.shift()) {
            if (cancelled) return;
            try {
              update(spec.specId, { links: await fetchSpecLinks(spec.specId) });
            } catch {
              update(spec.specId, { links: [], failed: true });
            }
          }
        };
        for (let i = 0; i < CONCURRENCY; i++) void worker();
      })
      .catch((err) => !cancelled && setError(errorMessage(err)));

    return () => {
      cancelled = true;
    };
  }, [docId]);

  const summary = useMemo(() => {
    if (!rows) return null;
    const done = rows.filter((r) => r.links !== null).length;
    const linkedSpecs = rows.filter((r) => (r.links?.length ?? 0) > 0).length;
    const totalLinks = rows.reduce((sum, r) => sum + (r.links?.length ?? 0), 0);
    return { done, linkedSpecs, totalLinks };
  }, [rows]);

  const visible = (rows ?? []).filter((r) => !onlyLinked || (r.links?.length ?? 0) > 0);

  return (
    <Modal title={`연결된 코드 · ${title}`} onClose={onClose} wide>
      {error && <p className="form-error">{error}</p>}
      {!error && rows === null && <p className="muted">핀 목록을 불러오는 중…</p>}

      {rows && summary && (
        <>
          <div className="code-dialog-head">
            <span className="muted">
              핀 {rows.length}개 중 <strong>{summary.linkedSpecs}개</strong>가 코드{' '}
              {summary.totalLinks}곳과 연결
              {summary.done < rows.length && ` · 확인 중 ${summary.done}/${rows.length}`}
            </span>
            <label className="check">
              <input
                type="checkbox"
                checked={onlyLinked}
                onChange={(e) => setOnlyLinked(e.target.checked)}
              />
              연결된 핀만
            </label>
          </div>

          {rows.length === 0 ? (
            <p className="muted">이 문서에는 핀이 없습니다.</p>
          ) : visible.length === 0 ? (
            <p className="muted">연결된 코드가 있는 핀이 없습니다.</p>
          ) : (
            <ul className="code-dialog-list">
              {visible.map(({ spec, links, failed }) => (
                <li key={spec.specId} className="code-dialog-item">
                  <div className="code-dialog-spec">
                    <span className="spec-chip">{spec.specId}</span>
                    <strong className="code-dialog-name">{spec.name}</strong>
                    <span className="muted small">{spec.pageNumber}p</span>
                    <span className="spacer" />
                    <Link
                      to={`/docs/${docId}?page=${spec.pageNumber}&highlight=${spec.specId}`}
                      className="link small"
                      onClick={onClose}
                    >
                      기획서에서 보기
                    </Link>
                  </div>
                  {links === null ? (
                    <p className="code-dialog-empty muted">확인 중…</p>
                  ) : failed ? (
                    <p className="code-dialog-empty form-error">불러오지 못했습니다.</p>
                  ) : links.length === 0 ? (
                    <p className="code-dialog-empty muted">연결된 코드 없음</p>
                  ) : (
                    <ul className="code-dialog-links">
                      {links.map((link) => (
                        <li key={`${link.projectPath}:${link.filePath}:${link.lineNumber}`}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            title={link.lineText}
                            className="code-dialog-link"
                          >
                            <span className="code-links-path">
                              {link.filePath}:{link.lineNumber}
                            </span>
                            <IconExternal size={13} />
                          </a>
                          <span className="muted small">{link.projectPath}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">GitLab 대상 브랜치의 마지막 스캔 기준입니다.</p>
        </>
      )}
    </Modal>
  );
}
