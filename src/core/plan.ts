import path from 'node:path';
import { primaryKind } from './profile.js';
import { pmAdd, pmInstall, pmRun, pmTest } from './commands.js';
import type {
  BadgeSpec,
  PlanAsset,
  PlanSection,
  ReadmePlan,
  RepoProfile,
  ThemeName,
} from './types.js';

export interface PlanOptions {
  theme?: ThemeName | 'auto';
  audience?: string;
  tagline?: string;
  demoUrl?: string;
}

const THEME_BY_KIND: Record<string, ThemeName> = {
  cli: 'terminal',
  app: 'bold',
  library: 'editorial',
  monorepo: 'minimal',
  template: 'playful',
  unknown: 'minimal',
};

function ensureSentence(text: string): string {
  const value = text.trim();
  if (!value) return '';
  const capitalized = value[0].toUpperCase() + value.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : capitalized + '.';
}

function kindWord(kind: string): string {
  switch (kind) {
    case 'library':
      return 'library';
    case 'cli':
      return 'command-line tool';
    case 'app':
      return 'application';
    case 'monorepo':
      return 'monorepo';
    case 'template':
      return 'template';
    default:
      return 'project';
  }
}

function githubSlug(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  return match ? `${match[1]}/${match[2]}` : null;
}

function repoDir(url: string): string {
  return url.replace(/\/$/, '').split('/').pop()?.replace(/\.git$/, '') ?? 'project';
}

function licenseNote(license: string): string {
  const permissive = /^(MIT|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|ISC|MPL-2\.0|Unlicense)$/i;
  if (permissive.test(license)) return 'Permissive license; use it in commercial and open-source projects.';
  if (/^GPL/i.test(license) || /^AGPL/i.test(license)) return 'Copyleft license; read the terms before distributing.';
  return 'See the license file for terms.';
}

function planBadges(profile: RepoProfile): BadgeSpec[] {
  const badges: BadgeSpec[] = [];
  const slug = githubSlug(profile.repoUrl);

  if (!profile.private && profile.name && profile.version) {
    badges.push({
      id: 'npm',
      label: 'npm',
      value: `v${profile.version}`,
      color: '#2563eb',
      mode: 'live',
      url: `https://img.shields.io/npm/v/${encodeURIComponent(profile.name)}.svg?label=npm&color=2563eb`,
      alt: `npm version ${profile.version}`,
    });
  }
  if (profile.license) {
    badges.push({
      id: 'license',
      label: 'license',
      value: profile.license,
      color: '#16a34a',
      mode: 'local',
      alt: `${profile.license} license`,
    });
  }
  if (profile.language !== 'Unknown') {
    badges.push({
      id: 'language',
      label: 'language',
      value: profile.language,
      color: '#0ea5e9',
      mode: 'local',
      alt: `Written in ${profile.language}`,
    });
  }
  if (profile.ci.length > 0 && slug) {
    const workflow = profile.ci[0].file.split('/').pop() ?? 'ci.yml';
    const branch = profile.git.branch ?? 'main';
    badges.push({
      id: 'ci',
      label: 'ci',
      value: 'status',
      color: '#16a34a',
      mode: 'live',
      url: `https://img.shields.io/github/actions/workflow/status/${slug}/${workflow}.svg?label=CI&branch=${encodeURIComponent(branch)}`,
      alt: 'CI status',
    });
  }
  if (profile.facts.nodeRange) {
    badges.push({
      id: 'node',
      label: 'node',
      value: profile.facts.nodeRange,
      color: '#339933',
      mode: 'local',
      alt: `Node ${profile.facts.nodeRange}`,
    });
  }
  if (profile.facts.zeroDependencies) {
    badges.push({
      id: 'deps',
      label: 'deps',
      value: '0',
      color: '#111827',
      mode: 'local',
      alt: 'Zero runtime dependencies',
    });
  }
  return badges.slice(0, 6);
}

function aboutText(profile: RepoProfile): string {
  if (profile.description.trim()) return ensureSentence(profile.description);
  if (profile.language === 'Unknown') return `${profile.displayName} is the project in this repository.`;
  return `${profile.displayName} is a ${profile.language} ${kindWord(primaryKind(profile))}.`;
}

function planFeatures(profile: RepoProfile): string[][] {
  const rows: string[][] = [];
  if (profile.facts.zeroDependencies) {
    rows.push(['Zero runtime dependencies', 'No production dependencies to audit or upgrade.']);
  }
  if (profile.facts.typescript) {
    rows.push(['TypeScript', 'Typed source with declarations.']);
  }
  if (profile.tests.files > 0) {
    const framework = profile.tests.framework ? ` (${profile.tests.framework})` : '';
    rows.push([
      'Tests included',
      `${profile.tests.files} test file${profile.tests.files === 1 ? '' : 's'}${framework}.`,
    ]);
  }
  if (profile.facts.hasCi) {
    rows.push([
      'CI configured',
      `${profile.ci.length} workflow${profile.ci.length === 1 ? '' : 's'} in the repository.`,
    ]);
  }
  if (profile.license) {
    rows.push([`${profile.license} licensed`, licenseNote(profile.license)]);
  }
  if (profile.facts.nodeRange) {
    rows.push([`Node ${profile.facts.nodeRange}`, 'Supported runtime.']);
  }
  if (profile.facts.hasDocker) {
    rows.push(['Docker', 'Dockerfile included for reproducible runs.']);
  }
  return rows;
}

function cloneInstall(profile: RepoProfile): string | null {
  if (!profile.repoUrl) return null;
  return `git clone ${profile.repoUrl}\ncd ${repoDir(profile.repoUrl)}\n${pmInstall(profile.packageManager)}`;
}

function planInstall(profile: RepoProfile): string | null {
  if (!profile.hasManifest) return null;
  const kind = primaryKind(profile);
  const pm = profile.packageManager;

  if (kind === 'library' && !profile.private && profile.name) return pmAdd(pm, profile.name);
  if (kind === 'cli' && !profile.private && profile.name) {
    const bin = profile.bins[0];
    return bin ? `npx -y -p ${profile.name} ${bin} --help` : `npx ${profile.name} --help`;
  }

  const cloned = cloneInstall(profile);
  if (cloned) {
    if (kind === 'app' && profile.scripts.some((s) => s.name === 'dev')) {
      return `${cloned}\n${pmRun(pm, 'dev')}`;
    }
    return cloned;
  }
  return pmInstall(pm);
}

function planDevelopment(profile: RepoProfile): string | null {
  if (!profile.hasManifest) return null;
  const pm = profile.packageManager;
  const lines = [pmInstall(pm)];
  if (profile.scripts.some((s) => s.name === 'build')) lines.push(pmRun(pm, 'build'));
  if (profile.scripts.some((s) => s.name === 'test')) lines.push(pmTest(pm));
  if (profile.scripts.some((s) => s.name === 'lint')) lines.push(pmRun(pm, 'lint'));
  return lines.length > 1 ? lines.join('\n') : null;
}

function planSections(profile: RepoProfile): PlanSection[] {
  const sections: PlanSection[] = [];
  const kind = primaryKind(profile);

  sections.push({ id: 'why', kind: 'prose', title: `Why ${profile.displayName}`, text: aboutText(profile) });

  const demoImage = profile.images.find((image) => /screenshot|demo|banner|hero|showcase/i.test(image));
  if (demoImage) {
    sections.push({ id: 'demo', kind: 'asset', title: 'Demo', asset: demoImage, text: 'A look at the project in use.' });
  }

  const features = planFeatures(profile);
  if (features.length > 0) {
    sections.push({ id: 'features', kind: 'table', title: 'Features', columns: ['Feature', 'Details'], rows: features });
  }

  const install = planInstall(profile);
  if (install) sections.push({ id: 'install', kind: 'code', title: 'Install', lang: 'bash', code: install });

  const jsExample = profile.examples.find((example) => /^(js|jsx|ts|tsx|javascript|typescript)$/i.test(example.lang));
  const bashExample = profile.examples.find((example) => /^(bash|sh|shell|console)$/i.test(example.lang));
  const quickstart = jsExample ?? (kind === 'cli' ? bashExample : undefined);
  if (quickstart) {
    sections.push({ id: 'quickstart', kind: 'code', title: 'Quick start', lang: quickstart.lang, code: quickstart.code, source: quickstart.source });
  }

  const installStem = install ? install.replace(/\s+--help$/, '').trim() : null;
  const usage = profile.examples
    .filter((example) => example !== quickstart)
    .filter((example) => !install || (example.code.trim() !== install.trim() && example.code.trim() !== installStem))
    .slice(0, 2);
  usage.forEach((example, index) => {
    sections.push({
      id: `usage-${index + 1}`,
      kind: 'code',
      title: index === 0 ? 'Usage' : 'More usage',
      lang: example.lang,
      code: example.code,
      source: example.source,
    });
  });

  if (profile.bins.length > 0) {
    sections.push({
      id: 'cli',
      kind: 'code',
      title: 'CLI',
      lang: 'bash',
      code: profile.bins.map((bin) => `${bin} --help`).join('\n'),
    });
  }

  if (profile.scripts.length > 0) {
    sections.push({
      id: 'scripts',
      kind: 'table',
      title: 'Scripts',
      columns: ['Script', 'Command'],
      rows: profile.scripts.map((script) => [`\`${script.name}\``, `\`${script.command}\``]),
    });
  }

  if (profile.envVars.length > 0) {
    sections.push({
      id: 'configuration',
      kind: 'table',
      title: 'Configuration',
      columns: ['Variable', 'Used in'],
      rows: profile.envVars.slice(0, 20).map((variable) => {
        const files = variable.files.slice(0, 2).map((file) => `\`${file}\``).join(', ');
        const extra = variable.files.length > 2 ? ` +${variable.files.length - 2}` : '';
        return [`\`${variable.name}\``, files + extra];
      }),
    });
  }

  const docs = profile.docs.filter((doc) => !/^README/i.test(doc.path));
  if (docs.length > 0) {
    sections.push({
      id: 'docs',
      kind: 'list',
      title: 'Documentation',
      items: docs.map((doc) => `[\`${doc.path}\`](${doc.path})`),
    });
  }

  const development = planDevelopment(profile);
  if (development) {
    sections.push({ id: 'development', kind: 'code', title: 'Development', lang: 'bash', code: development });
  }

  if (profile.repoUrl || profile.tests.files > 0) {
    sections.push({
      id: 'contributing',
      kind: 'prose',
      title: 'Contributing',
      text: 'Contributions are welcome. Open an issue before a large change, then run the development checks above.',
    });
  }

  if (profile.license) {
    sections.push({ id: 'license', kind: 'prose', title: 'License', text: `Released under the ${profile.license} license.` });
  }

  return sections;
}

export function heroCommand(profile: RepoProfile): string {
  const kind = primaryKind(profile);
  if (kind === 'cli' && profile.bins.length > 0 && profile.name) {
    const bin = profile.bins[0];
    return profile.private ? `${bin} --help` : `npx -y -p ${profile.name} ${bin} --help`;
  }
  if (kind === 'library' && profile.name && !profile.private) return `npm install ${profile.name}`;
  if (kind === 'app' || profile.private) {
    const runnable = profile.scripts.find((script) => script.name === 'dev' || script.name === 'start');
    if (runnable) return `${profile.packageManager} run ${runnable.name}`;
  }
  return 'whoami';
}

export function planReadme(profile: RepoProfile, options: PlanOptions = {}): ReadmePlan {
  const kind = primaryKind(profile);
  const theme =
    options.theme && options.theme !== 'auto'
      ? options.theme
      : (THEME_BY_KIND[kind] ?? 'minimal');
  const tagline = options.tagline?.trim() || profile.description.trim() || `${profile.displayName} — ${profile.language} ${kindWord(kind)}`;
  const assets: PlanAsset[] = [
    { id: 'hero', kind: 'hero', style: theme, alt: `${profile.displayName} — ${tagline}` },
    { id: 'social', kind: 'social', alt: `${profile.displayName} social preview` },
  ];

  return {
    version: 1,
    name: profile.displayName,
    packageName: profile.name,
    tagline,
    audience: options.audience ?? 'developers',
    theme,
    badges: planBadges(profile),
    hero: { headline: profile.displayName, tagline, assetId: 'hero' },
    sections: planSections(profile),
    assets,
  };
}
