import { apiJson, apiRequest } from '@/shared/api';

/** (ADMIN) GitLab 스캔 대상 프로젝트 — 이 화면에서만 쓰므로 page slice 안에 둔다 */
export interface GitLabProject {
  id: number;
  gitlabProjectId: number;
  path: string;
  webUrl: string;
  branch: string;
  scanStatus: 'NEVER' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  scanMessage: string | null;
  lastScannedSha: string | null;
  lastScannedAt: string | null;
  linkCount: number;
}

export function fetchGitLabProjects(): Promise<GitLabProject[]> {
  return apiRequest<GitLabProject[]>('/admin/gitlab/projects');
}

export function registerGitLabProject(path: string, branch: string): Promise<GitLabProject> {
  return apiJson<GitLabProject>('POST', '/admin/gitlab/projects', {
    path,
    branch: branch || undefined,
  });
}

export function rescanGitLabProject(id: number): Promise<void> {
  return apiRequest<void>(`/admin/gitlab/projects/${id}/scan`, { method: 'POST' });
}
