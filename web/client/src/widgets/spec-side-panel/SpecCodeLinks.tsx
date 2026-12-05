import { useEffect, useState } from 'react';
import { fetchSpecLinks, type SpecCodeLink } from '@/entities/spec';

/**
 * 선택한 핀을 참조하는 코드 목록 (Step 3). 인스펙터 섹션으로 표시한다.
 */
export function SpecCodeLinks({ specId }: { specId: string }) {
  const [links, setLinks] = useState<SpecCodeLink[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchSpecLinks(specId)
      .then((result) => {
        if (cancelled) return;
        setLinks(result);
        setFailed(false);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [specId]);

  return (
    <div className="inspector-section">
      <div className="inspector-section-head">
        <span>연결된 코드</span>
        {links && <span className="tabular-nums">{links.length}</span>}
      </div>
      {failed ? (
        <p className="code-links-empty muted">연결된 코드를 불러오지 못했습니다.</p>
      ) : links === null ? (
        <p className="code-links-empty muted">확인 중…</p>
      ) : links.length === 0 ? (
        <p className="code-links-empty muted">연결된 코드가 없습니다 (GitLab 기준)</p>
      ) : (
        <ul className="code-links-list">
          {links.map((link) => (
            <li key={`${link.projectPath}:${link.filePath}:${link.lineNumber}`}>
              <a href={link.url} target="_blank" rel="noreferrer" title={link.lineText}>
                <span className="code-links-path">
                  {link.filePath}:{link.lineNumber}
                </span>
                <span className="code-links-project muted">
                  {link.projectPath} · {link.commitSha.slice(0, 8)}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
