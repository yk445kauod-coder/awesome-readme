import { execFileSync } from 'node:child_process';

export interface GitInfo {
  branch: string | null;
  lastCommit: string | null;
  remote: string | null;
}

export function runGit(root: string, args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export function gitInfo(root: string): GitInfo {
  return {
    branch: runGit(root, ['rev-parse', '--abbrev-ref', 'HEAD']),
    lastCommit: runGit(root, ['log', '-1', '--pretty=format:%h %s']),
    remote: runGit(root, ['remote', 'get-url', 'origin']),
  };
}

export function normalizeRepoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let value = url.trim();
  if (value.startsWith('git@')) {
    value = 'https://' + value.slice(4).replace(':', '/');
  } else if (value.startsWith('ssh://git@')) {
    value = 'https://' + value.slice('ssh://git@'.length);
  } else if (value.startsWith('git://')) {
    value = 'https://' + value.slice('git://'.length);
  }
  value = value.replace(/\.git$/, '');
  return /^https?:\/\//.test(value) ? value : null;
}
