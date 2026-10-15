import { useEffect, useState } from 'react';
import { fetchSpecLinks, type SpecCodeLink } from '@/entities/spec';

/**
 * 선택한 핀을 참조하는 코드 목록 (Step 3, T3-04). GitLab 대상 브랜치를 스캔한 결과.
 * 링크는 스캔한 커밋에 고정된 GitLab 파일·줄 주소 (새 탭).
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

  if (failed) return <p className="code-links-empty muted">연결된 코드를 불러오지 못했습니다.</p>;
  if (links === null) return <p className="code-links-empty muted">연결된 코드 확인 중…</p>;
  if (links.length === 0) {
    return <p className="code-links-empty muted">연결된 코드 없음 (GitLab 대상 브랜치 기준)</p>;
  }

  return (
    <div className="code-links">
      <span className="code-links-title">연결된 코드 {links.length}곳</span>
      <ul>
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
    </div>
  );
}
