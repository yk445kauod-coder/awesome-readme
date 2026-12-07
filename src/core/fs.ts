import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DEFAULT_IGNORE = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.svelte-kit',
  'coverage',
  '.turbo',
  '.cache',
  'vendor',
  'target',
  '.awesome-readme',
]);

export function toPosix(p: string): string {
  return p.split(path.sep).join('/');
}

export function exists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

export function readText(p: string): string | null {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return null;
  }
}

export function writeText(p: string, text: string): void {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text, 'utf8');
}

export function writeJson(p: string, value: unknown): void {
  writeText(p, JSON.stringify(value, null, 2) + '\n');
}

export function readJson<T>(p: string): T | null {
  const text = readText(p);
  if (text === null) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function ensureDir(p: string): void {
  fs.mkdirSync(p, { recursive: true });
}

export interface WalkOptions {
  maxFiles?: number;
  ignore?: string[];
}

export function walk(root: string, opts: WalkOptions = {}): string[] {
  const out: string[] = [];
  const ignore = new Set([...DEFAULT_IGNORE, ...(opts.ignore ?? [])]);
  const max = opts.maxFiles ?? 8000;

  const visit = (dir: string): void => {
    if (out.length >= max) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (out.length >= max) return;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (ignore.has(entry.name)) continue;
        visit(abs);
      } else if (entry.isFile()) {
        out.push(toPosix(path.relative(root, abs)));
      }
    }
  };

  visit(root);
  return out;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function titleCase(value: string): string {
  return value
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: string): string {
  return escapeHtml(value);
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function isTextFile(p: string): boolean {
  return /\.(md|mdx|txt|js|jsx|ts|tsx|mjs|cjs|py|go|rs|rb|php|json|ya?ml|toml|env|example|sh)$/i.test(p);
}

export function lineCount(text: string): number {
  return text.split('\n').length;
}
