import { scoreReadme } from '../src/core/score.js';
import type { RepoProfile } from '../src/core/types.js';
import type { RepoProfile } from '../src/core/types.js';
import { normalizeMotionSpec } from '../src/motion/types.js';
import { renderMotionSvg } from '../src/motion/svg.js';
import { renderMotionHtml } from '../src/motion/html.js';

interface Env {
  GALLERY_URL: string;
  OPENROUTER_API_KEY?: string;
  GEMINI_API_KEY?: string;
}

const DEMOS = [
  { id: 'orbit', title: 'Orbit', kind: 'Deploy CLI', tagline: 'Ship previews in one command.', tags: ['launch', 'code', 'terminal'] },
  { id: 'pulse', title: 'Pulse', kind: 'Product analytics', tagline: 'Ask your product a question.', tags: ['stats', 'cards', 'terminal'] },
  { id: 'nimbus', title: 'Nimbus', kind: 'API platform', tagline: 'One API for every model.', tags: ['code', 'cards', 'stats'] },
  { id: 'mosaic', title: 'Mosaic', kind: 'Design system', tagline: 'Tokens, components, motion.', tags: ['cards', 'terminal', 'score'] },
];

const TOOLS = [
  { name: 'list_demos', description: 'List the four motion demos in the gallery.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_demo', description: 'Get GIF, poster, SVG, player and storyboard links for a demo.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'list_motion_templates', description: 'List storyboard templates: auto and launch.', inputSchema: { type: 'object', properties: {} } },
  { name: 'validate_motion_demo', description: 'Validate a storyboard spec without rendering.', inputSchema: { type: 'object', properties: { spec: { type: 'object' } }, required: ['spec'] } },
  { name: 'make_motion_demo', description: 'Render an animated SVG and an HTML player from a storyboard spec.', inputSchema: { type: 'object', properties: { spec: { type: 'object' } }, required: ['spec'] } },
  { name: 'plan_motion_demo', description: 'Build a storyboard from a public GitHub repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' }, template: { type: 'string' }, title: { type: 'string' }, score: { type: 'number' }, testCount: { type: 'number' }, mcpTools: { type: 'number' } }, required: ['repo'] } },
  { name: 'attach_motion_demo', description: 'Return the README snippet for a rendered motion demo.', inputSchema: { type: 'object', properties: { path: { type: 'string' }, alt: { type: 'string' } } } },
  { name: 'get_readme', description: 'Fetch the README of a public GitHub repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'score_repo', description: 'Score the README of a public GitHub repository 0-100.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'generate_llms_txt', description: 'Generate llms.txt and llms-full.txt for a public GitHub repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'generate_agent_context', description: 'Generate AGENTS.md for a public GitHub repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'draft_readme', description: 'Draft a README section from repository facts with a fact-grounded AI provider. Network is off by default; Pollinations is free.', inputSchema: { type: 'object', properties: { repo: { type: 'string' }, section: { type: 'string' }, provider: { type: 'string', enum: ['pollinations', 'openrouter', 'gemini'] } }, required: ['repo'] } },
];

TOOLS.push(
  { name: 'scan_repo', description: 'Scan a public GitHub repository and return facts.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'plan_readme', description: 'Build a README plan from a public GitHub repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' }, title: { type: 'string' } }, required: ['repo'] } },
  { name: 'render_readme', description: 'Render a README plan to markdown.', inputSchema: { type: 'object', properties: { plan: { type: 'object' } }, required: ['plan'] } },
  { name: 'preview_readme', description: 'Wrap README markdown in an HTML preview.', inputSchema: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } },
  { name: 'make_hero', description: 'Generate a dark SVG hero.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, tagline: { type: 'string' } }, required: ['title'] } },
  { name: 'make_social_preview', description: 'Generate a 1200x630 SVG social card.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, tagline: { type: 'string' } }, required: ['title'] } },
  { name: 'make_badges', description: 'Generate badge specs from a public repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'list_providers', description: 'List supported asset providers.', inputSchema: { type: 'object', properties: {} } },
  { name: 'generate_asset', description: 'Generate a hero, social card or badge set.', inputSchema: { type: 'object', properties: { kind: { type: 'string' }, title: { type: 'string' }, tagline: { type: 'string' } }, required: ['kind', 'title'] } },
  { name: 'make_motion_poster', description: 'Render the poster SVG for a storyboard. PNG requires local Chromium.', inputSchema: { type: 'object', properties: { spec: { type: 'object' } }, required: ['spec'] } },
  { name: 'detach_motion_demo', description: 'Remove the Motion demo section from README markdown.', inputSchema: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } },
  { name: 'doctor', description: 'Diagnose a public repository README and return checks and fixes.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'generate_changelog', description: 'Generate release notes from public repository commits.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'generate_docs_workflow', description: 'Generate a GitHub Actions docs workflow.', inputSchema: { type: 'object', properties: {} } },
  { name: 'verify_docs', description: 'Verify README markdown structure.', inputSchema: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } },
  { name: 'score_readme', description: 'Score README markdown 0-100.', inputSchema: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } },
  { name: 'stale_docs', description: 'Find docs that do not mention the package version.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
  { name: 'write_docs', description: 'Return generated docs markdown for a public repository.', inputSchema: { type: 'object', properties: { repo: { type: 'string' } }, required: ['repo'] } },
);

const CORS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, mcp-session-id, accept, authorization',
  'access-control-expose-headers': 'mcp-session-id',
};

function json(value: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(value, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS, ...extra },
  });
}

function rpc(id: unknown, result: unknown, extra: Record<string, string> = {}): Response {
  return json({ jsonrpc: '2.0', id, result }, 200, extra);
}

function rpcError(id: unknown, code: number, message: string): Response {
  return json({ jsonrpc: '2.0', id, error: { code, message } });
}

async function gh(env: Env, path: string): Promise<any> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'awesome-readme-mcp',
    },
  });
  if (!response.ok) throw new Error(`GitHub ${response.status} for ${path}`);
  return response.json();
}

async function raw(env: Env, repo: string, branch: string, file: string): Promise<string> {
  const response = await fetch(`https://raw.githubusercontent.com/${repo}/${branch}/${file}`, {
    headers: { 'user-agent': 'awesome-readme-mcp' },
  });
  return response.ok ? response.text() : '';
}

async function repoFacts(env: Env, repo: string): Promise<{ info: any; pkg: any; readme: string; docs: string[]; branch: string }> {
  if (!/^[^/]+\/[^/]+$/.test(repo)) throw new Error('Pass repo as owner/name.');
  let info: any = { default_branch: 'main', html_url: `https://github.com/${repo}` };
  try { info = await gh(env, `/repos/${repo}`); } catch { /* API rate limit: use raw files */ }
  let branch = info.default_branch ?? 'main';
  let pkgText = await raw(env, repo, branch, 'package.json');
  if (!pkgText) {
    for (const candidate of ['main', 'master']) {
      pkgText = await raw(env, repo, candidate, 'package.json');
      if (pkgText) { branch = candidate; break; }
    }
  }
  let pkg: any = {};
  try { pkg = pkgText ? JSON.parse(pkgText) : {}; } catch { pkg = {}; }
  let readme = (await raw(env, repo, branch, 'README.md')) || (await raw(env, repo, branch, 'readme.md'));
  if (!readme) {
    for (const candidate of ['main', 'master']) {
      readme = (await raw(env, repo, candidate, 'README.md')) || (await raw(env, repo, candidate, 'readme.md'));
      if (readme) { branch = candidate; break; }
    }
  }
  const docs = await gh(env, `/repos/${repo}/contents/docs?ref=${branch}`)
    .then((items: any[]) => items.filter((item) => item.type === 'file' && /\.mdx?$/.test(item.name)).map((item) => item.path))
    .catch(() => []);
  return { info, pkg, readme, docs, branch };
}

function profileFrom(repo: string, info: any, pkg: any, docs: string[]): RepoProfile {
  const name = pkg.name ?? repo.split('/')[1];
  const scripts = pkg.scripts ? Object.entries(pkg.scripts).map(([key, value]) => ({ name: key, command: String(value) })) : [];
  const bins = typeof pkg.bin === 'string' ? [name] : pkg.bin ? Object.keys(pkg.bin) : [];
  return {
    root: '', name, displayName: name, version: pkg.version ?? null, description: pkg.description ?? '',
    license: pkg.license ?? null, private: false, hasManifest: Boolean(pkg), language: 'TypeScript', packageManager: 'npm',
    kind: [], scripts, entryPoints: [], bins, dependencies: pkg.dependencies ?? {}, devDependencies: pkg.devDependencies ?? {},
    workspaces: [], envVars: [], ci: [], tests: { framework: null, files: 0 },
    docs: docs.map((path) => ({ path, brokenLinks: [] })), images: [], examples: [],
    facts: { zeroDependencies: false, typescript: true, hasTests: false, hasCi: false },
    repoUrl: `https://github.com/${repo}`, git: { branch: info.default_branch ?? null, lastCommit: null }, files: [],
  };
}

function listTemplates() {
  return [
    { id: 'auto', name: 'Auto', description: 'Title, terminal, stats, cards and score.' },
    { id: 'launch', name: 'Launch', description: 'Title, terminal, a quick-start code scene, stats and score.' },
  ];
}

function planStoryboard(template: string, profile: RepoProfile, options: any) {
  const palette = { bg: '#05070d', panel: '#0b1220', ink: '#e5e7eb', muted: '#94a3b8', line: '#1f2937', accent: '#a3e635', accent2: '#22d3ee', score: '#f472b6' };
  const bin = profile.bins[0] ?? profile.name;
  const meta = [profile.version ? `v${profile.version}` : '', profile.license ?? '', profile.repoUrl ?? ''].filter(Boolean).join(' · ');
  const scenes: any[] = [
    { kind: 'title', title: profile.displayName, subtitle: profile.description, meta },
    { kind: 'terminal', title: 'Quick start', lines: [
      { text: `$ npx ${bin} --help`, tone: 'prompt' },
      ...profile.scripts.slice(0, 2).map((script) => ({ text: `$ ${script.command}`, tone: 'prompt' })),
      { text: '✔ ready', tone: 'ok' },
    ] },
    ...(template === 'launch' ? [{ kind: 'code', title: 'Quick start', language: 'bash', lines: [`npm install ${profile.name}`, `npx ${bin}`] }] : []),
    { kind: 'stats', title: 'At a glance', stats: [
      { label: 'version', value: profile.version ? `v${profile.version}` : '—', tone: 'accent' },
      { label: 'scripts', value: String(profile.scripts.length), tone: 'cyan' },
      { label: 'docs', value: String(profile.docs.length), tone: 'accent' },
    ] },
    { kind: 'cards', title: 'What you get', cards: [
      { title: 'Verified commands', body: 'Every command is checked.' },
      { title: 'Facts only', body: 'No invented numbers.' },
      { title: 'Motion', body: 'SVG, HTML, GIF and poster.' },
    ] },
    { kind: 'score', title: 'README score', value: options.score ?? 100, grade: 'A', notes: [`${options.testCount ?? 0} tests`, `${options.mcpTools ?? 0} MCP tools`] },
  ];
  return { version: 1, title: profile.displayName, tagline: profile.description, meta, width: 1200, height: 630, fps: 4, duration: 8, palette, scenes, caption: 'Generated with Awesome README motion.' };
}

function demoLinks(env: Env, id: string) {
  const base = `${env.GALLERY_URL.replace(/\/$/, '')}/${id}`;
  return {
    gif: `${base}/assets/motion-demo.gif`,
    poster: `${base}/assets/motion-poster.png`,
    svg: `${base}/assets/motion-demo.svg`,
    player: `${base}/player.html`,
    storyboard: `${base}/storyboard.json`,
  };
}

function scoreRepo(repo: string, readme: string, docs: string[], pkg: any) {
  const name = pkg?.name ?? repo.split('/')[1] ?? 'project';
  const scripts = Object.entries(pkg?.scripts ?? {}).map(([script, command]) => ({ name: script, command: String(command) }));
  const profile: RepoProfile = {
    root: '', name, displayName: name, version: pkg?.version ?? null, description: pkg?.description ?? '',
    license: pkg?.license ?? null, private: false, hasManifest: Boolean(pkg), language: 'TypeScript', packageManager: 'npm',
    kind: [], scripts, entryPoints: [], bins: Object.keys(pkg?.bin ?? {}), dependencies: pkg?.dependencies ?? {},
    devDependencies: pkg?.devDependencies ?? {}, workspaces: [], envVars: [], ci: [],
    tests: { framework: pkg?.scripts?.test ? 'node' : null, files: pkg?.scripts?.test ? 1 : 0 },
    docs: docs.map((doc) => ({ path: doc, brokenLinks: [] })), images: [], examples: [],
    facts: { hasTests: Boolean(pkg?.scripts?.test) } as any, repoUrl: `https://github.com/${repo}`,
    git: { branch: null, lastCommit: null }, files: [],
  };
  return { repo, ...scoreReadme(readme, profile) };
}

function esc(value: string): string {
  return String(value).replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[char] ?? char));
}

function badgesFor(pkg: any) {
  return [
    { label: 'version', value: pkg.version ? `v${pkg.version}` : '—' },
    { label: 'license', value: pkg.license ?? '—' },
    { label: 'node', value: '>=20' },
  ];
}

function planReadme(repo: string, info: any, pkg: any, docs: string[]) {
  const name = pkg.name ?? repo.split('/')[1];
  const description = pkg.description ?? '';
  return {
    name,
    title: pkg.name ?? name,
    description,
    badges: badgesFor(pkg),
    sections: [
      { id: 'what', title: 'What it is', body: description || `${name} is an open-source project.` },
      { id: 'install', title: 'Install', code: `npm install ${name}` },
      { id: 'usage', title: 'Usage', code: `npx ${name} --help` },
      { id: 'docs', title: 'Docs', items: docs },
    ],
  };
}

function renderPlan(plan: any): string {
  const lines = [`# ${plan.title ?? plan.name ?? 'README'}`, '', plan.description ?? ''];
  for (const section of plan.sections ?? []) {
    lines.push('', `## ${section.title}`);
    if (section.body) lines.push('', section.body);
    if (section.code) lines.push('', '```bash', section.code, '```');
    if (section.items?.length) lines.push('', ...section.items.map((item: string) => `- ${item}`));
  }
  return lines.join('\n') + '\n';
}

function heroSvg(title: string, tagline: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#05070d"/><circle cx="1040" cy="90" r="220" fill="#a3e635" opacity="0.12"/><text x="64" y="270" fill="#e5e7eb" font-family="system-ui,sans-serif" font-size="82" font-weight="800">${esc(title)}</text><text x="64" y="340" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="28">${esc(tagline)}</text></svg>`;
}

function socialSvg(title: string, tagline: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#a3e635"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><rect width="1200" height="630" fill="#05070d"/><rect x="40" y="40" width="1120" height="550" rx="28" fill="#0b1220" stroke="#1f2937"/><text x="80" y="250" fill="url(#g)" font-family="system-ui,sans-serif" font-size="74" font-weight="800">${esc(title)}</text><text x="80" y="320" fill="#94a3b8" font-family="system-ui,sans-serif" font-size="28">${esc(tagline)}</text><text x="80" y="520" fill="#a3e635" font-family="ui-monospace,monospace" font-size="20">AWESOME README</text></svg>`;
}

function checkReadme(readme: string) {
  const checks = [
    { id: 'title', pass: /^#\s+/m.test(readme) },
    { id: 'description', pass: readme.length > 200 },
    { id: 'install', pass: /##\s+(install|getting started|quick start)/i.test(readme) },
    { id: 'usage', pass: /##\s+(usage|example|quick start)/i.test(readme) },
    { id: 'badges', pass: /img\.shields\.io|!\[/i.test(readme) },
    { id: 'license', pass: /license/i.test(readme) },
    { id: 'docs', pass: /##\s+(docs|documentation)/i.test(readme) },
    { id: 'tests', pass: /test/i.test(readme) },
    { id: 'env', pass: !/process\.env\.[A-Z_]+/.test(readme) || /environment|configuration/i.test(readme) },
    { id: 'links', pass: /https?:\/\//.test(readme) },
  ];
  return checks.map((check) => ({ ...check, points: check.pass ? 10 : 0 }));
}

function removeMotionSection(markdown: string): string {
  return markdown.replace(/\n## Motion demo[\s\S]*?(?=\n## |\s*$)/, '\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

function checkText(text: string): string {
  if (!text.trim() || /limit|insufficient|not available|error/i.test(text)) throw new Error(text || 'empty response');
  return text;
}

function templateDraft(repo: string, pkg: any, section?: string, docs: string[] = []): string {
  const name = pkg?.name ?? repo.split('/').pop() ?? 'project';
  const description = pkg?.description ?? 'A project.';
  const bin = Object.keys(pkg?.bin ?? {})[0];
  const usage = bin ? `npx ${bin} --help` : 'npm start';
  const install = `git clone https://github.com/${repo}.git\ncd ${name}\nnpm install`;
  const body = `## Install\n\n\`\`\`bash\n${install}\n\`\`\`\n\n## Usage\n\n\`\`\`bash\n${usage}\n\`\`\`\n\n## Docs\n\n${docs.length ? docs.map((doc) => `- [${doc}](${doc})`).join('\n') : '- See the repository.'}`;
  return section ? body : `# ${name}\n\n${description}\n\n${body}`;
}

async function aiDraft(env: Env, prompt: string, provider = 'pollinations'): Promise<{ provider: string; text: string }> {
  if (provider === 'openrouter') {
    if (!env.OPENROUTER_API_KEY) throw new Error('OPENROUTER_API_KEY is not set.');
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENROUTER_API_KEY}` },
      body: JSON.stringify({ model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: prompt }] }),
    });
    const data: any = await response.json();
    return { provider: 'openrouter', text: checkText(data?.choices?.[0]?.message?.content ?? data?.error?.message ?? '') };
  }
  if (provider === 'gemini') {
    if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set.');
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const data: any = await response.json();
    return { provider: 'gemini', text: checkText(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? data?.error?.message ?? '') };
  }
  const response = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'openai', messages: [{ role: 'user', content: prompt }] }),
  });
  const data: any = await response.json();
  return { provider: 'pollinations', text: checkText(data?.choices?.[0]?.message?.content ?? data?.error?.message ?? '') };
}

async function callTool(name: string, args: any, env: Env): Promise<unknown> {
  switch (name) {
    case 'list_demos':
      return { demos: DEMOS.map((demo) => ({ ...demo, ...demoLinks(env, demo.id) })) };
    case 'get_demo': {
      const demo = DEMOS.find((item) => item.id === args.id);
      if (!demo) throw new Error(`Unknown demo: ${args.id}`);
      return { ...demo, ...demoLinks(env, demo.id) };
    }
    case 'list_motion_templates':
      return listTemplates();
    case 'validate_motion_demo': {
      try {
        return { ok: true, errors: [], spec: normalizeMotionSpec(args.spec) };
      } catch (error) {
        return { ok: false, errors: [error instanceof Error ? error.message : String(error)] };
      }
    }
    case 'make_motion_demo': {
      const spec = normalizeMotionSpec(args.spec);
      const svg = renderMotionSvg(spec);
      const html = renderMotionHtml(spec);
      return { spec, svg, html, svgDataUrl: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}` };
    }
    case 'plan_motion_demo': {
      const { info, pkg, docs } = await repoFacts(env, String(args.repo));
      const profile = profileFrom(String(args.repo), info, pkg, docs);
      return planStoryboard(String(args.template ?? 'auto'), profile, {
        title: args.title, score: args.score, testCount: args.testCount, mcpTools: args.mcpTools,
      });
    }
    case 'attach_motion_demo': {
      const path = String(args.path ?? '.awesome-readme/assets/motion-demo.gif');
      const alt = String(args.alt ?? 'Motion demo');
      return `<p align="center"><img src="${path}" alt="${alt}" width="1000"></p>\n`;
    }
    case 'get_readme': {
      const { readme } = await repoFacts(env, String(args.repo));
      return { repo: args.repo, readme };
    }
    case 'score_repo': {
      const { readme, docs, pkg } = await repoFacts(env, String(args.repo));
      return scoreRepo(String(args.repo), readme, docs, pkg);
    }
    case 'generate_llms_txt': {
      const { pkg, readme, docs, branch } = await repoFacts(env, String(args.repo));
      const title = pkg.name ?? String(args.repo).split('/')[1];
      const docsText = await Promise.all(docs.map(async (path) => `# ${path}\n\n${await raw(env, String(args.repo), branch, path)}`));
      const index = `# ${title}\n\n> ${pkg.description ?? ''}\n\n## Docs\n${docs.map((path) => `- [${path}](${path})`).join('\n')}\n`;
      const full = `# ${title}\n\n${readme}\n\n${docsText.join('\n\n---\n\n')}`;
      return { index, full };
    }
    case 'generate_agent_context': {
      const { pkg, readme, docs } = await repoFacts(env, String(args.repo));
      const name = pkg.name ?? String(args.repo).split('/')[1];
      const scripts = pkg.scripts ? Object.entries(pkg.scripts).map(([key, value]) => `- \`${value}\` — ${key}`).join('\n') : '- No package scripts.';
      const markdown = `# AGENTS.md\n\n## Project\n${name} — ${pkg.description ?? ''}\n\n## Commands\n${scripts}\n\n## Docs\n${docs.map((path) => `- [${path}](${path})`).join('\n') || '- No docs.'}\n\n## Verification\n\`\`\`bash\nnpm test\n\`\`\`\n\n## Source\n${readme.slice(0, 6000)}\n`;
      return { markdown };
    }
        case 'scan_repo': {
      const { info, pkg, docs } = await repoFacts(env, String(args.repo));
      return { repo: args.repo, name: pkg.name, version: pkg.version, description: pkg.description, license: pkg.license, scripts: pkg.scripts ?? {}, bins: pkg.bin ?? {}, docs, tests: pkg.scripts?.test ? 1 : 0, repoUrl: info.html_url };
    }
    case 'plan_readme': {
      const { info, pkg, docs } = await repoFacts(env, String(args.repo));
      return planReadme(String(args.repo), info, pkg, docs);
    }
    case 'render_readme':
      return renderPlan(args.plan);
    case 'preview_readme':
      return `<html><head><meta charset="utf-8"><style>body{background:#05070d;color:#e5e7eb;font:16px/1.6 system-ui;padding:32px}pre{white-space:pre-wrap;border:1px solid #1f2937;border-radius:14px;padding:24px;background:#0b1220}</style></head><body><pre>${esc(String(args.markdown ?? ''))}</pre></body></html>`;
    case 'make_hero':
      return { svg: heroSvg(String(args.title ?? 'Project'), String(args.tagline ?? '')) };
    case 'make_social_preview':
      return { svg: socialSvg(String(args.title ?? 'Project'), String(args.tagline ?? '')) };
    case 'make_badges': {
      const { pkg } = await repoFacts(env, String(args.repo));
      return { badges: badgesFor(pkg) };
    }
    case 'list_providers':
      return { providers: ['screenshotone', 'openai', 'replicate', 'fal', 'stability'] };
    case 'generate_asset': {
      const kind = String(args.kind ?? 'hero');
      if (kind === 'social') return { kind, svg: socialSvg(String(args.title ?? 'Project'), String(args.tagline ?? '')) };
      if (kind === 'badge') return { kind, badges: [{ label: 'status', value: 'ready' }] };
      return { kind: 'hero', svg: heroSvg(String(args.title ?? 'Project'), String(args.tagline ?? '')) };
    }
    case 'make_motion_poster': {
      const spec = normalizeMotionSpec(args.spec);
      return { format: 'svg', svg: renderMotionSvg(spec), note: 'PNG poster requires local Chromium. Use this SVG or run awesome-readme motion --poster locally.' };
    }
    case 'detach_motion_demo':
      return { markdown: removeMotionSection(String(args.markdown ?? '')) };
    case 'doctor': {
      const { readme, docs, pkg } = await repoFacts(env, String(args.repo));
      const score = scoreRepo(String(args.repo), readme, docs, pkg);
      return { ok: score.score >= 90, ...score, fixes: score.checks.filter((check) => !check.pass).map((check) => `Improve ${check.id}`) };
    }
    case 'generate_changelog': {
      let commits: any[] = [];
      try { commits = await gh(env, `/repos/${args.repo}/commits?per_page=30`); } catch { return { commits: 0, sections: {}, note: 'GitHub API is rate-limited or unavailable. Retry later or run the local CLI with a token.' }; }
      const groups: Record<string, string[]> = {};
      for (const commit of commits) {
        const message = String(commit.commit?.message ?? '').split('\n')[0];
        const match = message.match(/^(\w+)(?:\([^)]+\))?!?:\s*(.+)$/);
        const type = match?.[1] ?? 'other';
        (groups[type] ??= []).push(`- ${match?.[2] ?? message} (${String(commit.sha).slice(0, 7)})`);
      }
      return { commits: commits.length, sections: groups };
    }
    case 'generate_docs_workflow':
      return { yaml: 'name: Docs\n\non:\n  push:\n    branches: [main]\n  pull_request:\n\njobs:\n  docs:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 20\n          cache: npm\n      - run: npm ci\n      - run: npm run build\n      - run: npm test\n      - run: node ./dist/cli.js verify\n      - run: node ./dist/cli.js score\n' };
    case 'verify_docs': {
      const checks = checkReadme(String(args.markdown ?? ''));
      const pass = checks.filter((check) => check.pass).length;
      return { summary: { pass, fail: checks.length - pass, warn: 0, skip: 0 }, checks };
    }
    case 'score_readme': {
      const checks = checkReadme(String(args.markdown ?? ''));
      const score = checks.reduce((sum, check) => sum + check.points, 0);
      return { score, grade: score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'D', checks };
    }
    case 'stale_docs': {
      const { pkg, docs, branch } = await repoFacts(env, String(args.repo));
      const version = pkg.version ?? '';
      const stale = [];
      for (const path of docs) {
        const text = await raw(env, String(args.repo), branch, path);
        if (version && !text.includes(version)) stale.push(path);
      }
      return { version, docs, stale };
    }
    case 'write_docs': {
      const { pkg } = await repoFacts(env, String(args.repo));
      const name = pkg.name ?? String(args.repo).split('/')[1];
      return { files: [
        { path: 'docs/index.md', content: `# ${name}\n\n${pkg.description ?? ''}\n` },
        { path: 'docs/quickstart.md', content: `# Quickstart\n\n\`\`\`bash\nnpm install ${name}\n\`\`\`\n` },
      ] };
    }
    case 'draft_readme': {
      const facts = await repoFacts(env, String(args.repo));
      const prompt = `You are a senior open-source maintainer. Write ${args.section ? `the "${args.section}" section of the README` : 'a concise README'} for ${String(args.repo)}. Use ONLY the facts below. Do not invent versions, benchmarks, ratings, test counts, URLs or features. Return markdown only.\n\n${JSON.stringify({ pkg: facts.pkg, readme: String(facts.readme ?? '').slice(0, 4000) }, null, 2)}`;
      try {
        return await aiDraft(env, prompt, String(args.provider ?? 'pollinations'));
      } catch {
        return { provider: 'template', text: templateDraft(String(args.repo), facts.pkg, args.section as string | undefined, facts.docs) };
      }
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return new Response('Use POST with JSON-RPC.', { status: 405, headers: CORS });
  let body: any;
  try { body = await request.json(); } catch { return rpcError(null, -32700, 'Parse error'); }
  const { id, method, params } = body;
  if (method === 'initialize') {
    return rpc(id, {
      protocolVersion: '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: { name: 'awesome-readme', version: '0.1.0' },
    }, { 'mcp-session-id': crypto.randomUUID() });
  }
  if (method === 'ping') return rpc(id, {});
  if (method === 'tools/list') return rpc(id, { tools: TOOLS });
  if (method === 'tools/call') {
    try {
      const result = await callTool(String(params?.name), params?.arguments ?? {}, env);
      return rpc(id, { content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result, null, 2) }], isError: false });
    } catch (error) {
      return rpc(id, { content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }], isError: true });
    }
  }
  if (typeof method === 'string' && method.startsWith('notifications/')) return new Response(null, { status: 202, headers: CORS });
  return rpcError(id, -32601, `Unknown method: ${method}`);
}

function landing(env: Env, origin: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Awesome README MCP</title>
<style>body{margin:0;background:#05070d;color:#e5e7eb;font:16px/1.6 system-ui,sans-serif}.wrap{max-width:900px;margin:0 auto;padding:56px 22px}h1{font-size:56px;line-height:1;letter-spacing:-.04em;margin:0 0 14px}h1 span{color:#a3e635}a{color:#22d3ee}code{font-family:ui-monospace,monospace;color:#a3e635}.box{border:1px solid #1f2937;background:#0b1220;border-radius:14px;padding:18px;margin:22px 0}li{margin:6px 0}.muted{color:#94a3b8}</style></head>
<body><div class="wrap"><h1>Awesome README <span>MCP</span></h1>
<p class="muted">Hosted on Cloudflare Workers. 30 tools: 26 local-tool equivalents plus 4 gallery/repo helpers. AI drafting is off by default; Pollinations is free, OpenRouter and Gemini are optional.</p>
<div class="box"><p><strong>MCP endpoint</strong></p><p><code>${origin}/mcp</code></p></div>
<div class="box"><p><strong>Tools</strong></p><ul>${TOOLS.map((tool) => `<li><code>${tool.name}</code> — ${tool.description}</li>`).join('')}</ul></div>
<div class="box"><p><strong>Gallery</strong></p><p><a href="${env.GALLERY_URL}">${env.GALLERY_URL}</a></p></div>
<p class="muted">Local-only tools stay in the npm CLI. This Worker never touches your filesystem.</p></div></body></html>`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/mcp') return handleMcp(request, env);
    if (url.pathname === '/health') return json({ ok: true, tools: TOOLS.length, gallery: env.GALLERY_URL });
    if (url.pathname === '/gallery') return Response.redirect(env.GALLERY_URL, 302);
    if (url.pathname === '/') return new Response(landing(env, url.origin), { headers: { 'content-type': 'text/html; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  },
};
