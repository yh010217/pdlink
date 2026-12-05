import { apiRequest } from '@/shared/api';

export interface GitLabChange {
  project: string;
  kind: 'COMMIT' | 'MR';
  ref: string;
  title: string | null;
  url: string;
  mrState: string | null;
  onTargetBranch: boolean;
}

export interface GitLabChanges {
  changes: GitLabChange[];
  configured: boolean;
  partial: boolean;
}

export function fetchChanges(target: string, signal: AbortSignal) {
  return apiRequest<GitLabChanges>(`/gitlab/changes?target=${encodeURIComponent(target)}`, { signal });
}
