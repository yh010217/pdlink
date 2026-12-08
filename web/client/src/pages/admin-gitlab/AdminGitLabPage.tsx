import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import {
  Button,
  EmptyState,
  FormError,
  IconExternal,
  IconGitBranch,
  IconRefresh,
  LoadingState,
  StatusBadge,
  toast,
  type StatusTone,
} from '@/shared/ui';
import {
  fetchGitLabProjects,
  registerGitLabProject,
  rescanGitLabProject,
  type GitLabProject,
} from './api';

const STATUS_META: Record<GitLabProject['scanStatus'], { label: string; tone: StatusTone }> = {
  NEVER: { label: '스캔 전', tone: 'neutral' },
  RUNNING: { label: '스캔 중', tone: 'info' },
  SUCCEEDED: { label: '완료', tone: 'success' },
  FAILED: { label: '실패', tone: 'danger' },
};

/**
 * (ADMIN) GitLab 연동 프로젝트 관리 (T3-05). 등록하면 전체 스캔이 백그라운드로 실행된다.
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
      toast(`${project.path} 등록 — 전체 스캔을 시작합니다.`, 'success');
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
      toast(`${project.path} 전체 재스캔을 예약했습니다.`, 'success');
      window.setTimeout(load, 1000);
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <section className="admin-page">
      <div className="page-head">
        <div className="page-heading">
          <h1>GitLab 연동</h1>
          <p className="muted admin-desc">
            대상 브랜치에 Push되면 서버가 바뀐 파일을 GitLab에서 읽어 <code>@spec</code> 주석 위치를
            갱신합니다. 설정 방법은 저장소의 <code>gitlab-sync/README.md</code>를 참고하세요.
          </p>
        </div>
        <div className="page-actions">
          <Button icon={<IconRefresh size={15} />} onClick={load}>
            새로고침
          </Button>
        </div>
      </div>
      <form
        className="panel admin-form"
        aria-labelledby="gitlab-register-heading"
        onSubmit={handleRegister}
      >
        <h2 className="section-heading" id="gitlab-register-heading">
          프로젝트 등록
        </h2>
        <label className="form-field admin-form-path">
          <span>GitLab 프로젝트 경로 또는 ID</span>
          <input
            placeholder="예: group/project 또는 1234"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            required
          />
        </label>
        <label className="form-field admin-form-branch">
          <span className="form-field-label">
            대상 브랜치 <small>기본: develop</small>
          </span>
          <input placeholder="develop" value={branch} onChange={(e) => setBranch(e.target.value)} />
        </label>
        <Button type="submit" variant="brand" disabled={submitting || !path.trim()}>
          {submitting ? '등록 중…' : '등록 + 전체 스캔'}
        </Button>
      </form>

      <h2 className="section-heading admin-results-heading" id="gitlab-projects-heading">
        등록된 프로젝트
      </h2>
      {error && <FormError message={error} />}
      {!error && projects === null && (
        <LoadingState label="프로젝트 목록을 불러오는 중…" centered />
      )}

      {projects !== null && projects.length === 0 && (
        <EmptyState
          icon={<IconGitBranch size={20} />}
          title="등록된 프로젝트가 없습니다"
          description="위에서 GitLab 프로젝트 경로를 입력해 첫 전체 스캔을 시작해 보세요."
        />
      )}

      {projects !== null && projects.length > 0 && (
        <div className="table-wrap">
          <table className="table" aria-labelledby="gitlab-projects-heading">
            <thead>
              <tr>
                <th>프로젝트</th>
                <th>브랜치</th>
                <th>상태</th>
                <th>링크</th>
                <th>마지막 스캔</th>
                <th className="table-action-col">작업</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const status = STATUS_META[p.scanStatus];
                return (
                  <tr key={p.id}>
                    <td>
                      <a className="link" href={p.webUrl} target="_blank" rel="noreferrer">
                        <span>{p.path}</span>
                        <IconExternal size={13} />
                      </a>
                    </td>
                    <td>
                      <span className="doc-id">{p.branch}</span>
                    </td>
                    <td className="table-cell-wrap">
                      <StatusBadge tone={status.tone} loading={p.scanStatus === 'RUNNING'}>
                        {status.label}
                      </StatusBadge>
                      {p.scanMessage && <div className="muted small">{p.scanMessage}</div>}
                    </td>
                    <td>{p.linkCount}</td>
                    <td>
                      {p.lastScannedAt ? formatDateTime(p.lastScannedAt) : '-'}
                      {p.lastScannedSha && (
                        <div className="muted small">{p.lastScannedSha.slice(0, 8)}</div>
                      )}
                    </td>
                    <td className="table-action-col">
                      <Button
                        size="sm"
                        onClick={() => void handleRescan(p)}
                        disabled={p.scanStatus === 'RUNNING'}
                      >
                        전체 재스캔
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
