import path from 'node:path';
import { primaryKind } from './profile.js';
import { readText } from './fs.js';
import { runGit } from './git.js';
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

function planBadges(profile: RepoProfile): BadgeSpec[] {
  const badges: BadgeSpec[] = [];
  const slug = githubSlug(profile.repoUrl);

  if (profile.version) {
    badges.push({
      id: 'version',
      label: 'version',
      value: `v${profile.version}`,
      color: '#2563eb',
      mode: 'local',
      alt: `Version ${profile.version}`,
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

function docsSection(profile: RepoProfile, title: string): string | null {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const heading = new RegExp(`^##\\s+${escaped}\\s*$`, 'i');
  for (const doc of profile.docs) {
    const text = readText(path.join(profile.root, doc.path));
    if (!text) continue;
    const lines = text.split('\n');
    const start = lines.findIndex((line) => heading.test(line));
    if (start === -1) continue;
    const end = lines.findIndex((line, index) => index > start && /^##\s+/.test(line));
    const body = lines.slice(start + 1, end === -1 ? undefined : end).join('\n').trim();
    if (!body) continue;
    return body.length > 1600 ? body.slice(0, 1600).trimEnd() + '\n\n…' : body;
  }
  return null;
}

function planHighlights(profile: RepoProfile): string[] {
  const items: string[] = [];
  if (profile.facts.typescript) {
    items.push(profile.facts.nodeRange ? `TypeScript on Node ${profile.facts.nodeRange}.` : 'TypeScript source.');
  } else if (profile.language !== 'Unknown') {
    items.push(`${profile.language} source.`);
  }
  if (profile.facts.zeroDependencies) items.push('No runtime dependencies.');
  if (profile.bins.length > 0) {
    items.push(`CLI: ${profile.bins.map((bin) => `\`${bin}\``).join(', ')}.`);
  }
  if (profile.tests.files > 0) {
    const framework = profile.tests.framework ? ` (${profile.tests.framework})` : '';
    items.push(`${profile.tests.files} test file${profile.tests.files === 1 ? '' : 's'}${framework}.`);
  }
  if (profile.facts.hasCi) {
    items.push(`Workflows: ${profile.ci.length}.`);
  }
  if (profile.facts.hasDocker) items.push('Dockerfile included.');
  if (profile.license) items.push(`${profile.license} licensed.`);
  return items.slice(0, 5);
}

function cloneInstall(profile: RepoProfile): string | null {
  if (!profile.repoUrl) return null;
  return `git clone ${profile.repoUrl}\ncd ${repoDir(profile.repoUrl)}\n${pmInstall(profile.packageManager)}`;
}

function isRepoRoot(profile: RepoProfile): boolean {
  const top = runGit(profile.root, ['rev-parse', '--show-toplevel']);
  return !top || path.resolve(top) === path.resolve(profile.root);
}

function planInstall(profile: RepoProfile): string | null {
  if (!profile.hasManifest) return null;
  const kind = primaryKind(profile);
  const pm = profile.packageManager;

  if (kind === 'library' && !profile.private && profile.name) return pmAdd(pm, profile.name);
  if (kind === 'cli' && profile.bins.length > 0) {
    const bin = profile.bins[0];
    const build = profile.scripts.some((script) => script.name === 'build') ? pmRun(pm, 'build') : null;
    const cloned = isRepoRoot(profile) ? cloneInstall(profile) : null;
    const entry = profile.entryPoints.find((point) => /cli|bin|mcp/i.test(point));
    const run = entry ? `node ${entry} --help` : `${bin} --help`;
    return [cloned ?? pmInstall(pm), build, run, '# optional: npm link'].filter(Boolean).join('\n');
  }

  const cloned = isRepoRoot(profile) ? cloneInstall(profile) : null;
  if (cloned) {
    if (kind === 'app' && profile.scripts.some((s) => s.name === 'dev')) {
      return `${cloned}\n${pmRun(pm, 'dev')}`;
    }
    return cloned;
  }

  const lines = [pmInstall(pm)];
  if (kind === 'app' && profile.scripts.some((s) => s.name === 'dev')) lines.push(pmRun(pm, 'dev'));
  return lines.join('\n');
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

  const why =
    docsSection(profile, `Why ${profile.displayName}`) ?? docsSection(profile, 'Why') ?? aboutText(profile);
  sections.push({ id: 'why', kind: 'prose', title: `Why ${profile.displayName}`, text: why });

  const demoImage =
    profile.images.find((image) => /screenshot|demo|showcase/i.test(image)) ??
    profile.images.find((image) => /banner|hero/i.test(image));
  if (demoImage) {
    sections.push({ id: 'demo', kind: 'asset', title: 'Demo', asset: demoImage, text: 'A look at the project in use.' });
  }

  const how = docsSection(profile, 'How it works');
  if (how) sections.push({ id: 'how', kind: 'prose', title: 'How it works', text: how });

  const highlights = planHighlights(profile);
  if (highlights.length > 0) {
    sections.push({ id: 'highlights', kind: 'list', title: 'Highlights', items: highlights });
  }

  const install = planInstall(profile);
  if (install) sections.push({ id: 'install', kind: 'code', title: 'Install', lang: 'bash', code: install });

  const installStem = install ? install.replace(/\s+--help$/, '').trim() : null;
  const isSetupCommand = (code: string) =>
    /^(npm|pnpm|yarn|bun)\s+(install|i|ci|test|run|build|start|dev)\b/m.test(code.trim());
  const isInstallExample = (code: string) => {
    if (!install) return false;
    return code.trim() === install.trim() || code.trim() === installStem;
  };
  const jsExample = profile.examples.find((example) => /^(js|jsx|ts|tsx|javascript|typescript)$/i.test(example.lang));
  const bashExample = profile.examples.find(
    (example) =>
      /^(bash|sh|shell|console)$/i.test(example.lang) &&
      !isSetupCommand(example.code) &&
      !isInstallExample(example.code),
  );
  const quickstart = kind === 'cli' ? (bashExample ?? jsExample) : (jsExample ?? bashExample);
  if (quickstart) {
    sections.push({ id: 'quickstart', kind: 'code', title: 'Quick start', lang: quickstart.lang, code: quickstart.code, source: quickstart.source });
  }
  if (kind === 'cli' && profile.bins.length > 0 && !quickstart) {
    const bin = profile.bins[0];
    sections.push({ id: 'usage', kind: 'code', title: 'Usage', lang: 'bash', code: `${bin} --help\n${bin} --name Ada`, text: 'The CLI is the main interface.' });
  }

  const usage = profile.examples
    .filter((example) => example !== quickstart)
    .filter((example) => !isSetupCommand(example.code))
    .filter((example) => !isInstallExample(example.code))
    .slice(0, 2);
  usage.forEach((example, index) => {
    const importsPackage = profile.name ? example.code.includes(profile.name) : false;
    const text =
      index === 0 && importsPackage
        ? `After \`npm link\` in the clone, run \`npm link ${profile.name}\` in your project so the import resolves.`
        : undefined;
    sections.push({
      id: `usage-${index + 1}`,
      kind: 'code',
      title: index === 0 ? 'Usage' : 'More usage',
      lang: example.lang,
      code: example.code,
      source: example.source,
      text,
    });
  });

  const mcpBin = profile.bins.find((bin) => /mcp/i.test(bin));
  if (mcpBin) {
    const serverName = profile.name.split('/').pop() || profile.displayName;
    const mcpEntry = profile.entryPoints.find((point) => /mcp/i.test(point));
    const mcpCommand = mcpEntry ? `node ${mcpEntry}` : mcpBin;
    sections.push({
      id: 'mcp',
      kind: 'code',
      title: 'MCP server',
      lang: 'bash',
      text: 'Claude Code example. Any MCP client works.',
      code: `claude mcp add ${serverName} -- ${mcpCommand}`,
    });
  }

  const mcpTools = docsSection(profile, 'MCP tools');
  if (mcpTools) sections.push({ id: 'mcp-tools', kind: 'prose', title: 'MCP tools', text: mcpTools });

  const verified = docsSection(profile, 'What gets verified');
  if (verified) sections.push({ id: 'verified', kind: 'prose', title: 'What gets verified', text: verified });

  const safety = docsSection(profile, 'Safety');
  if (safety) sections.push({ id: 'safety', kind: 'prose', title: 'Safety', text: safety });

  if (profile.bins.length > 0 && kind !== 'cli') {
    const cli = profile.bins.map((bin) => `${bin} --help`).join('\n');
    sections.push({ id: 'cli', kind: 'details', title: 'CLI', text: 'Commands', code: '```bash\n' + cli + '\n```' });
  }

  const scripts = profile.scripts;
  const development = planDevelopment(profile);
  if (scripts.length > 0 || development) {
    const cell = (value: string) => value.replace(/\|/g, '\\|');
    const parts: string[] = [];
    if (scripts.length > 0) {
      const rows = scripts.map((script) => `| \`${cell(script.name)}\` | \`${cell(script.command)}\` |`);
      parts.push(['| Script | Command |', '| --- | --- |', ...rows].join('\n'));
    }
    if (development) {
      parts.push('```bash\n' + development + '\n```');
    }
    sections.push({ id: 'development', kind: 'details', title: 'Development', text: 'Scripts and commands', code: parts.join('\n\n') });
  }

  if (profile.envVars.length > 0) {
    const cell = (value: string) => value.replace(/\|/g, '\\|');
    const rows = profile.envVars.slice(0, 20).map((variable) => {
      const files = variable.files.slice(0, 2).map((file) => `\`${cell(file)}\``).join(', ');
      const extra = variable.files.length > 2 ? ` +${variable.files.length - 2}` : '';
      return `| \`${cell(variable.name)}\` | ${files}${extra} |`;
    });
    sections.push({
      id: 'configuration',
      kind: 'details',
      title: 'Configuration',
      text: 'Environment variables',
      code: ['| Variable | Used in |', '| --- | --- |', ...rows].join('\n'),
    });
  }

  const docs = profile.docs.filter(
    (doc) => !/^README/i.test(doc.path) && !/^docs\/README\.md$/i.test(doc.path),
  );
  if (docs.length > 0) {
    sections.push({
      id: 'docs',
      kind: 'list',
      title: 'Documentation',
      items: docs.map((doc) => `[\`${doc.path}\`](${doc.path})`),
    });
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
  if (kind === 'cli' && profile.bins.length > 0) {
    const entry = profile.entryPoints.find((point) => /cli|bin|mcp/i.test(point));
    return entry ? `node ${entry} --help` : `${profile.bins[0]} --help`;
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

  const sections = planSections(profile);
  const demo = sections.find((section) => section.kind === 'asset')?.asset;

  return {
    version: 1,
    name: profile.displayName,
    packageName: profile.name,
    tagline,
    audience: options.audience ?? 'developers',
    theme,
    badges: planBadges(profile),
    hero: { headline: profile.displayName, tagline, assetId: demo ? 'demo' : 'hero' },
    sections,
    assets,
  };
}
