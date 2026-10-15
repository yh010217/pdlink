import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import { toast } from '@/shared/ui';
import {
  fetchGitLabProjects,
  registerGitLabProject,
  rescanGitLabProject,
  type GitLabProject,
} from './api';

const STATUS_LABEL: Record<GitLabProject['scanStatus'], string> = {
  NEVER: '스캔 전',
  RUNNING: '스캔 중',
  SUCCEEDED: '완료',
  FAILED: '실패',
};

/**
 * (ADMIN) GitLab 연동 프로젝트 관리 (T3-05). 등록하면 전체 스캔이 백그라운드로 실행된다.
 * Webhook을 등록한 프로젝트는 첫 Push 때 자동 등록되므로, 여기서는 첫 스캔·재스캔·브랜치 변경에 쓴다.
 */
export function AdminGitLabPage() {
  const [projects, setProjects] = useState<GitLabProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [path, setPath] = useState('');
  const [branch, setBranch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    fetchGitLabProjects()
      .then((list) => {
        setProjects(list);
        setError(null);
      })
      .catch((err) =>
        setError(
          err instanceof ApiError && err.status === 403
            ? '관리자만 볼 수 있습니다.'
            : errorMessage(err),
        ),
      );
  }, []);

  useEffect(load, [load]);

  // 스캔 중인 프로젝트가 있으면 5초마다 상태 갱신
  const running = projects?.some((p) => p.scanStatus === 'RUNNING') ?? false;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(load, 5000);
    return () => window.clearInterval(timer);
  }, [running, load]);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const project = await registerGitLabProject(path.trim(), branch.trim());
      toast(`${project.path} 등록 — 전체 스캔을 시작합니다.`);
      setPath('');
      setBranch('');
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRescan = async (project: GitLabProject) => {
    try {
      await rescanGitLabProject(project.id);
      toast(`${project.path} 전체 재스캔을 예약했습니다.`);
      window.setTimeout(load, 1000);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section className="admin-page">
      <div className="page-head">
        <h1>GitLab 연동</h1>
        <button type="button" className="btn" onClick={load}>
          새로고침
        </button>
      </div>
      <p className="muted">
        대상 브랜치에 Push되면 서버가 바뀐 파일을 GitLab에서 읽어 <code>@spec</code> 주석 위치를
        갱신합니다. 설정 방법은 저장소의 <code>gitlab-sync/README.md</code>.
      </p>

      <form className="panel admin-form" onSubmit={handleRegister}>
        <input
          placeholder="GitLab 프로젝트 경로 (group/project) 또는 id"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          required
        />
        <input
          placeholder="브랜치 (비우면 기본: develop)"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
        />
        <button type="submit" className="btn" disabled={submitting || !path.trim()}>
          등록 + 전체 스캔
        </button>
      </form>

      {error && <p className="form-error">{error}</p>}
      {projects !== null && projects.length === 0 && (
        <p className="muted">등록된 프로젝트가 없습니다.</p>
      )}

      {projects !== null && projects.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>프로젝트</th>
              <th>브랜치</th>
              <th>상태</th>
              <th>링크</th>
              <th>마지막 스캔</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>
                  <a className="link" href={p.webUrl} target="_blank" rel="noreferrer">
                    {p.path}
                  </a>
                </td>
                <td>{p.branch}</td>
                <td>
                  <span className={`status status--${p.scanStatus.toLowerCase()}`}>
                    {STATUS_LABEL[p.scanStatus]}
                  </span>
                  {p.scanMessage && <div className="muted small">{p.scanMessage}</div>}
                </td>
                <td>{p.linkCount}</td>
                <td>
                  {p.lastScannedAt ? formatDateTime(p.lastScannedAt) : '-'}
                  {p.lastScannedSha && (
                    <div className="muted small">{p.lastScannedSha.slice(0, 8)}</div>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => handleRescan(p)}
                    disabled={p.scanStatus === 'RUNNING'}
                  >
                    전체 재스캔
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
