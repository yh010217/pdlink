import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { fetchChanges, type GitLabChanges } from '@/entities/change';
import { fetchSpecSpaces, type SpaceBacklink } from '@/entities/space';
import { IconExternal, StatusBadge, type StatusTone } from '@/shared/ui';

const MR_LABEL: Record<string, { label: string; tone: StatusTone }> = {
  draft: { label: '초안', tone: 'neutral' },
  opened: { label: '열림', tone: 'info' },
  merged: { label: '머지됨', tone: 'success' },
  closed: { label: '닫힘', tone: 'danger' },
  locked: { label: '잠김', tone: 'warning' },
};

export function RelatedChanges({
  target,
  initiallyOpen = false,
}: {
  target: string;
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <details
      className="related-changes"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{target.startsWith('SPEC-') ? '관련 변경 · 직접 연결' : '관련 변경'}</summary>
      {open && <ChangeList key={target} target={target} />}
    </details>
  );
}

function ChangeList({ target }: { target: string }) {
  const [result, setResult] = useState<GitLabChanges | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    fetchChanges(target, request.signal)
      .then(setResult)
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [target]);

  if (failed) return <p className="muted">GitLab 변경 연결을 불러오지 못했습니다.</p>;
  if (!result) return <p className="muted">관련 변경을 불러오는 중…</p>;
  if (!result.configured)
    return <p className="muted">GitLab 미연동 · 로컬 커밋은 IDE에서 확인할 수 있습니다.</p>;
  return (
    <>
      {result.partial && <p className="muted">일부 GitLab 연결을 확인하지 못했습니다.</p>}
      {result.changes.length === 0 && !result.partial && (
        <p className="muted">공유된 변경 연결이 없습니다.</p>
      )}
      <ul>
        {result.changes.map((change) => {
          const ref = change.kind === 'MR' ? `!${change.ref}` : change.ref.slice(0, 8);
          const mrMeta = change.kind === 'MR' ? MR_LABEL[change.mrState ?? ''] : null;
          return (
            <li key={`${change.project}:${change.kind}:${change.ref}`}>
              <a className="link" href={change.url} target="_blank" rel="noreferrer">
                <span>
                  {ref} {change.title}
                </span>
                <IconExternal size={13} />
              </a>
              <small className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {mrMeta && <StatusBadge tone={mrMeta.tone}>{mrMeta.label}</StatusBadge>}
                <span>
                  {[
                    change.project,
                    change.kind === 'MR' && !mrMeta ? 'MR 상태 확인 불가' : null,
                    change.onTargetBranch ? '대상 브랜치 반영' : 'MR 브랜치',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </small>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function SpecRelatedWork({ specId, embed = false }: { specId: string; embed?: boolean }) {
  const [spaces, setSpaces] = useState<SpaceBacklink[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetchSpecSpaces(specId, request.signal)
      .then(setSpaces)
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [specId]);

  return (
    <div className="spec-related-work">
      {(spaces.length > 0 || failed) && (
        <div className="related-changes">
          <strong>관련 Space</strong>
          {failed && <p className="muted">관련 Space를 불러오지 못했습니다.</p>}
          <ul>
            {spaces.map((space) => (
              <li key={`${space.id}:${space.role}`}>
                {embed ? (
                  <Link
                    className="link"
                    to={`/embed/spaces/${space.id}?fromSpec=${encodeURIComponent(specId)}`}
                  >
                    {space.title}
                  </Link>
                ) : (
                  <a
                    className="link"
                    href={`/spaces/${space.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>{space.title}</span>
                    <IconExternal size={13} />
                  </a>
                )}
                <small className="muted">
                  {space.role === 'REFERENCE' ? '이 SPEC을 참고함' : '이 SPEC이 구현 대상'}
                </small>
              </li>
            ))}
          </ul>
        </div>
      )}
      <RelatedChanges target={specId} />
    </div>
  );
}
