import path from 'node:path';
import { writeText } from './fs.js';
import { runGit } from './git.js';

export interface ChangelogOptions {
  since?: string;
  write?: boolean;
}

export interface ChangelogResult {
  markdown: string;
  path?: string;
  commits: number;
  sections: Record<string, string[]>;
}

const GROUPS: [string, string][] = [
  ['feat', 'Features'],
  ['fix', 'Fixes'],
  ['perf', 'Performance'],
  ['docs', 'Docs'],
  ['refactor', 'Refactor'],
  ['test', 'Tests'],
  ['build', 'Build'],
  ['ci', 'CI'],
  ['chore', 'Chores'],
  ['other', 'Other'],
];

export function generateChangelog(rootInput: string, options: ChangelogOptions = {}): ChangelogResult {
  const root = path.resolve(rootInput);
  const since = options.since ?? 'HEAD~30';
  const log = runGit(root, ['log', '--no-merges', '--pretty=format:%h%x09%s', `${since}..HEAD`]) ?? '';
  const commits = log
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, ...rest] = line.split('\t');
      return { hash, subject: rest.join('\t') };
    });

  const sections: Record<string, string[]> = {};
  for (const commit of commits) {
    const match = commit.subject.match(/^([a-z]+)(?:\([^)]+\))?!?:\s*(.+)$/i);
    const type = match?.[1]?.toLowerCase() ?? 'other';
    const group = GROUPS.some(([id]) => id === type) ? type : 'other';
    (sections[group] ??= []).push(`- ${match?.[2] ?? commit.subject} (${commit.hash})`);
  }

  const lines = ['# Changelog', '', `Generated from ${since}..HEAD.`, ''];
  for (const [id, title] of GROUPS) {
    const items = sections[id];
    if (!items || items.length === 0) continue;
    lines.push(`## ${title}`, '', ...items, '');
  }
  if (commits.length === 0) lines.push('No commits in this range.', '');

  const markdown = lines.join('\n');
  const result: ChangelogResult = { markdown, commits: commits.length, sections };
  if (options.write) {
    const file = path.join(root, 'CHANGELOG.md');
    writeText(file, markdown);
    result.path = file;
  }
  return result;
}
