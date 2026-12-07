import path from 'node:path';
import { exists, readJson, readText, titleCase, toPosix, walk } from './fs.js';
import { gitInfo, normalizeRepoUrl } from './git.js';
import type {
  CiInfo,
  CodeExample,
  EnvVarInfo,
  ProjectKind,
  RepoFacts,
  RepoProfile,
  ScriptInfo,
} from './types.js';

interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  displayName?: string;
  private?: boolean;
  license?: string | { type?: string };
  main?: string;
  module?: string;
  browser?: string;
  types?: string;
  typings?: string;
  exports?: unknown;
  bin?: string | Record<string, string>;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  engines?: { node?: string };
  workspaces?: string[] | { packages?: string[] };
  repository?: string | { url?: string };
  homepage?: string;
}

const SOURCE_EXT = /\.(js|jsx|ts|tsx|mjs|cjs|py|go|rs|rb|php)$/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|svg|webp|avif)$/i;
const DOC_EXT = /\.(md|mdx)$/i;

function unscoped(name: string): string {
  return name.includes('/') ? name.split('/').pop() ?? name : name;
}

function detectPackageManager(root: string, files: string[]): string {
  if (files.some((f) => /^bun\.lockb?$/.test(f))) return 'bun';
  if (files.some((f) => f === 'pnpm-lock.yaml')) return 'pnpm';
  if (files.some((f) => f === 'yarn.lock')) return 'yarn';
  if (files.some((f) => f === 'package-lock.json')) return 'npm';
  if (exists(path.join(root, 'bun.lockb')) || exists(path.join(root, 'bun.lock'))) return 'bun';
  return 'npm';
}

function detectLicense(root: string, pkg: PackageJson, files: string[]): string | null {
  if (typeof pkg.license === 'string') return pkg.license;
  if (pkg.license && typeof pkg.license === 'object' && pkg.license.type) return pkg.license.type;

  const licenseFile = files.find((f) => /(^|\/)(LICENSE|LICENCE|COPYING)(\.(md|txt))?$/i.test(f));
  if (!licenseFile) return null;

  const text = readText(path.join(root, licenseFile)) ?? '';
  if (/MIT License|Permission is hereby granted, free of charge/i.test(text)) return 'MIT';
  if (/Apache License/i.test(text)) return 'Apache-2.0';
  if (/GNU GENERAL PUBLIC LICENSE/i.test(text)) {
    return /Version 3/i.test(text) ? 'GPL-3.0' : 'GPL-2.0';
  }
  if (/BSD 3-Clause/i.test(text)) return 'BSD-3-Clause';
  if (/BSD 2-Clause/i.test(text)) return 'BSD-2-Clause';
  if (/ISC License/i.test(text)) return 'ISC';
  if (/Mozilla Public License/i.test(text)) return 'MPL-2.0';
  return 'Custom';
}

function detectLanguage(root: string, files: string[], pkg: PackageJson): string {
  if (exists(path.join(root, 'go.mod'))) return 'Go';
  if (exists(path.join(root, 'Cargo.toml'))) return 'Rust';
  if (exists(path.join(root, 'pyproject.toml')) || exists(path.join(root, 'requirements.txt'))) {
    return 'Python';
  }
  if (exists(path.join(root, 'composer.json'))) return 'PHP';
  if (exists(path.join(root, 'Gemfile'))) return 'Ruby';
  if (exists(path.join(root, 'tsconfig.json')) || files.some((f) => /\.(ts|tsx)$/i.test(f))) {
    return 'TypeScript';
  }
  if (files.some((f) => /\.(js|jsx|mjs|cjs)$/i.test(f)) || pkg.name) return 'JavaScript';
  return 'Unknown';
}

function flattenExports(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) flattenExports(item, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) flattenExports(item, out);
  }
}

function entryPointsOf(root: string, pkg: PackageJson, files: string[]): string[] {
  const out = new Set<string>();
  for (const key of ['main', 'module', 'browser', 'types', 'typings'] as const) {
    const value = pkg[key];
    if (typeof value === 'string') out.add(value);
  }
  if (pkg.exports) {
    const exportPaths: string[] = [];
    flattenExports(pkg.exports, exportPaths);
    for (const exportPath of exportPaths) out.add(exportPath);
  }
  if (typeof pkg.bin === 'string') out.add(pkg.bin);
  if (pkg.bin && typeof pkg.bin === 'object') {
    for (const value of Object.values(pkg.bin)) out.add(value);
  }
  for (const candidate of ['src/index.ts', 'src/index.js', 'src/index.mjs', 'index.ts', 'index.js']) {
    if (files.includes(candidate)) out.add(candidate);
  }
  return [...out].filter((v) => typeof v === 'string' && v.length > 0);
}

function binsOf(pkg: PackageJson): string[] {
  if (typeof pkg.bin === 'string') return [unscoped(pkg.name ?? 'cli')];
  if (pkg.bin && typeof pkg.bin === 'object') return Object.keys(pkg.bin);
  return [];
}

function workspacesOf(root: string, pkg: PackageJson, files: string[]): string[] {
  const fromPkg = Array.isArray(pkg.workspaces)
    ? pkg.workspaces
    : pkg.workspaces && Array.isArray(pkg.workspaces.packages)
      ? pkg.workspaces.packages
      : [];
  if (fromPkg.length > 0) return fromPkg;

  const pnpm = readText(path.join(root, 'pnpm-workspace.yaml'));
  if (pnpm) {
    const found = pnpm
      .split('\n')
      .map((line) => line.match(/^\s*-\s*['"]?([^'"#]+)['"]?\s*$/)?.[1]?.trim())
      .filter((v): v is string => Boolean(v));
    if (found.length > 0) return found;
  }

  const nested = files.filter((f) => /(^|\/)packages\/[^/]+\/package\.json$/.test(f));
  if (nested.length > 0) return ['packages/*'];
  return [];
}

function collectScripts(pkg: PackageJson): ScriptInfo[] {
  return Object.entries(pkg.scripts ?? {})
    .filter(([, command]) => typeof command === 'string')
    .map(([name, command]) => ({ name, command }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function collectEnvVars(root: string, files: string[], docs: string[]): EnvVarInfo[] {
  const patterns = [
    /process\.env\.([A-Z_][A-Z0-9_]*)/g,
    /process\.env\[['"]([A-Z_][A-Z0-9_]*)['"]\]/g,
    /import\.meta\.env\.([A-Z_][A-Z0-9_]*)/g,
    /os\.environ\.get\(['"]([A-Z_][A-Z0-9_]*)['"]\)/g,
    /os\.getenv\(['"]([A-Z_][A-Z0-9_]*)['"]\)/g,
    /requiresKey:\s*['"]([A-Z_][A-Z0-9_]*)['"]/g,
  ];
  const found = new Map<string, Set<string>>();
  const sourceFiles = files
    .filter((file) => SOURCE_EXT.test(file))
    .filter((file) => !/(^|\/)(tests?|__tests__|fixtures?)\//.test(file))
    .filter((file) => !/\.(test|spec)\.[^.]+$/i.test(file))
    .filter((file) => !file.startsWith('examples/'))
    .filter((file) => !file.startsWith('docs/superpowers/'))
    .slice(0, 3000);

  for (const file of sourceFiles) {
    const text = readText(path.join(root, file));
    if (!text || text.length > 200_000) continue;
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(text))) {
        const name = match[1];
        if (!found.has(name)) found.set(name, new Set());
        found.get(name)?.add(file);
      }
    }
  }

  const documentedText = [
    '.env.example',
    '.env.sample',
    '.env.template',
    'README.md',
    ...docs,
  ]
    .map((file) => readText(path.join(root, file)) ?? '')
    .join('\n');

  return [...found.entries()]
    .map(([name, set]) => ({
      name,
      files: [...set].sort(),
      documented: new RegExp(`\\b${name}\\b`).test(documentedText),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function collectCi(root: string, files: string[]): CiInfo[] {
  const out: CiInfo[] = [];
  const workflowFiles = files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f));
  for (const file of workflowFiles) {
    const text = readText(path.join(root, file)) ?? '';
    const triggers = new Set<string>();
    const onBlock = text.match(/(?:^|\n)on:\s*\n([\s\S]*?)(?:\n[a-zA-Z]|\n*$)/);
    if (onBlock) {
      for (const line of onBlock[1].split('\n')) {
        const match = line.match(/^\s{2}([a-zA-Z_]+):/);
        if (match) triggers.add(match[1]);
      }
    } else {
      const inline = text.match(/(?:^|\n)on:\s*([^\n]+)/);
      if (inline) inline[1].split(/[,\s]+/).filter(Boolean).forEach((v) => triggers.add(v));
    }
    out.push({ file, triggers: [...triggers].sort() });
  }
  if (files.includes('.gitlab-ci.yml')) out.push({ file: '.gitlab-ci.yml', triggers: [] });
  if (files.includes('.circleci/config.yml')) out.push({ file: '.circleci/config.yml', triggers: [] });
  return out;
}

function collectTests(root: string, files: string[], pkg: PackageJson): { framework: string | null; files: number } {
  const testFiles = files.filter(
    (f) => (/\.(test|spec)\.[^.]+$/i.test(f) || /(^|\/)__tests__\//.test(f)) && !f.startsWith('examples/'),
  );
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const frameworks: Array<[string, string]> = [
    ['vitest', 'vitest'],
    ['jest', 'jest'],
    ['mocha', 'mocha'],
    ['ava', 'ava'],
    ['@playwright/test', 'playwright'],
    ['cypress', 'cypress'],
    ['tap', 'tap'],
  ];
  let framework: string | null = null;
  for (const [dep, name] of frameworks) {
    if (deps[dep]) {
      framework = name;
      break;
    }
  }
  if (!framework && Object.values(pkg.scripts ?? {}).some((s) => /node\s+--test/.test(s))) {
    framework = 'node:test';
  }
  return { framework, files: testFiles.length };
}

function collectDocs(files: string[]): { path: string; brokenLinks: string[] }[] {
  return files
    .filter(
      (f) =>
        !f.startsWith('docs/superpowers/') &&
        (/^README(\.md|\.mdx)$/i.test(f) || /^docs\/.+\.(md|mdx)$/i.test(f) || f === 'CONTRIBUTING.md' || f === 'CHANGELOG.md'),
    )
    .slice(0, 60)
    .map((file) => ({ path: file, brokenLinks: [] }));
}

function collectImages(files: string[]): string[] {
  const images = files.filter(
    (f) => IMAGE_EXT.test(f) && !f.startsWith('.awesome-readme/') && !f.includes('/.awesome-readme/') && !f.startsWith('examples/'),
  );
  const score = (f: string): number => {
    let value = 0;
    if (/screenshot|demo|banner|hero|cover|showcase/i.test(f)) value += 5;
    if (/^docs\//.test(f)) value += 3;
    if (/^\.github\//.test(f)) value += 2;
    if (/^assets\//.test(f)) value += 2;
    if (!f.includes('/')) value += 1;
    return value;
  };
  return images.sort((a, b) => score(b) - score(a) || a.localeCompare(b)).slice(0, 20);
}

function collectExamples(root: string, docs: string[]): CodeExample[] {
  const out: CodeExample[] = [];
  const seen = new Set<string>();
  const priority = (doc: string) => {
    if (doc === 'README.md') return 0;
    if (/quickstart/i.test(doc)) return 1;
    if (/^docs\/index\.md$/i.test(doc)) return 2;
    return 3;
  };
  const ordered = [...docs].sort((a, b) => priority(a) - priority(b) || a.localeCompare(b));
  for (const doc of ordered) {
    const text = readText(path.join(root, doc));
    if (!text) continue;
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text))) {
      const lang = match[1] || 'text';
      const code = match[2].trim();
      if (!code || code.length > 4000) continue;
      if (!/^(js|jsx|ts|tsx|javascript|typescript|bash|sh|shell|console)$/i.test(lang)) continue;
      const key = lang + '\n' + code;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ lang, code, source: doc });
      if (out.length >= 12) return out;
    }
  }
  return out;
}

function detectKinds(pkg: PackageJson, bins: string[], workspaces: string[], scripts: ScriptInfo[]): ProjectKind[] {
  const kinds = new Set<ProjectKind>();
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const scriptsMap = Object.fromEntries(scripts.map((s) => [s.name, s.command]));
  const hasFramework = ['next', 'nuxt', 'react', 'vue', 'svelte', 'express', 'fastify', 'koa', '@nestjs/core'].some(
    (dep) => Boolean(deps[dep]),
  );

  if (workspaces.length > 0) kinds.add('monorepo');
  if (bins.length > 0) kinds.add('cli');
  if (pkg.main || pkg.module || pkg.exports) kinds.add('library');
  if (hasFramework && (scriptsMap.start || scriptsMap.dev)) kinds.add('app');
  if (/^create-|-template$|template/i.test(pkg.name ?? '')) kinds.add('template');
  if (kinds.size === 0) kinds.add('unknown');
  return [...kinds];
}

export function scanRepo(rootInput: string): RepoProfile {
  const root = path.resolve(rootInput);
  const files = walk(root, { maxFiles: 8000 });
  const pkg = readJson<PackageJson>(path.join(root, 'package.json')) ?? {};

  const docs = collectDocs(files);
  const docPaths = docs.map((d) => d.path);
  const scripts = collectScripts(pkg);
  const dependencies = pkg.dependencies ?? {};
  const devDependencies = pkg.devDependencies ?? {};
  const bins = binsOf(pkg);
  const workspaces = workspacesOf(root, pkg, files);
  const license = detectLicense(root, pkg, files);
  const language = detectLanguage(root, files, pkg);
  const packageManager = detectPackageManager(root, files);
  const git = gitInfo(root);
  const repoUrl =
    normalizeRepoUrl(typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url) ??
    normalizeRepoUrl(git.remote) ??
    normalizeRepoUrl(pkg.homepage);

  const tests = collectTests(root, files, pkg);
  const ci = collectCi(root, files);
  const envVars = collectEnvVars(root, files, docPaths);
  const examples = collectExamples(root, docPaths);
  const name = pkg.name ?? path.basename(root);
  const packageCount = files.filter((f) => f.endsWith('package.json')).length;

  const facts: RepoFacts = {
    zeroDependencies: Object.keys(dependencies).length === 0,
    typescript: exists(path.join(root, 'tsconfig.json')) || files.some((f) => /\.(ts|tsx)$/i.test(f)),
    hasTests: tests.files > 0 || scripts.some((s) => s.name === 'test'),
    hasCi: ci.length > 0,
    hasDocker: files.includes('Dockerfile') || files.includes('docker-compose.yml') || files.includes('compose.yaml'),
    hasLicense: Boolean(license),
    license,
    nodeRange: pkg.engines?.node ?? null,
    packageCount: Math.max(1, packageCount),
  };

  return {
    root,
    name,
    displayName: pkg.displayName ?? titleCase(unscoped(name)),
    version: pkg.version ?? null,
    description: pkg.description ?? '',
    license,
    private: Boolean(pkg.private),
    hasManifest: exists(path.join(root, 'package.json')),
    language,
    packageManager,
    kind: detectKinds(pkg, bins, workspaces, scripts),
    scripts,
    entryPoints: entryPointsOf(root, pkg, files),
    bins,
    dependencies,
    devDependencies,
    workspaces,
    envVars,
    ci,
    tests,
    docs,
    images: collectImages(files),
    examples,
    facts,
    repoUrl,
    git: { branch: git.branch, lastCommit: git.lastCommit },
    files,
  };
}

export function primaryKind(profile: RepoProfile): ProjectKind {
  const order: ProjectKind[] = ['cli', 'app', 'library', 'monorepo', 'template', 'unknown'];
  for (const kind of order) {
    if (profile.kind.includes(kind)) return kind;
  }
  return 'unknown';
}
