import path from 'node:path';
import { exists, readText } from './fs.js';
import type { Check, AwesomeReadmeConfig, RepoProfile, VerifyResult } from './types.js';

export interface VerifyOptions {
  network?: boolean;
  config?: AwesomeReadmeConfig;
}

const BASH_LANGS = new Set(['bash', 'sh', 'shell', 'console', 'zsh']);
const ALLOWED_TOOLS = new Set([
  'cd', 'export', 'mkdir', 'cp', 'mv', 'rm', 'echo', 'cat', 'touch', 'chmod', 'sudo',
  'brew', 'apt', 'apt-get', 'apk', 'docker', 'docker-compose', 'git', 'curl', 'wget',
  'npx', 'bunx', 'pip', 'pip3', 'python', 'python3', 'go', 'cargo', 'make', 'deno',
  'node', 'kubectl', 'helm', 'terraform', 'aws', 'gcloud', 'az', 'psql', 'mysql',
  'redis-cli', 'code', 'open', 'sleep', 'source', 'set', 'unset', 'which', 'ls',
  'pwd', 'tree', 'find', 'grep', 'sed', 'awk', 'jq', 'yq', 'tmux', 'screen', 'ssh',
  'scp', 'rsync', 'tar', 'unzip', 'zip', 'gh', 'flyctl', 'vercel', 'netlify',
  'claude', 'cursor', 'codex', 'gemini', 'qwen', 'opencode',
]);

function lineAt(text: string, index: number): number {
  return text.slice(0, Math.max(0, index)).split('\n').length;
}

function splitCommands(line: string): string[] {
  return line
    .replace(/\|\|/g, '\n')
    .split(/&&|;|\n|\|/)
    .map((part) => part.trim())
    .filter(Boolean);
}

interface CommandResult {
  command: string;
  status: 'ok' | 'missing' | 'unverifiable';
  detail?: string;
}

function hasScript(profile: RepoProfile, name: string): boolean {
  return profile.scripts.some((script) => script.name === name);
}

function classifyCommand(command: string, profile: RepoProfile): CommandResult {
  const cleaned = command.replace(/^\$\s+/, '').trim();
  if (!cleaned) return { command, status: 'unverifiable' };
  const first = cleaned.split(/\s+/)[0];

  const manager = cleaned.match(/^(npm|pnpm|yarn|bun)\b\s*(.*)$/);
  if (manager) {
    const tool = manager[1];
    const rest = manager[2].trim();
    const words = rest.split(/\s+/).filter(Boolean);
    const sub = words[0];
    if (!sub) return { command: cleaned, status: 'ok' };
    if (['install', 'i', 'ci', 'add', 'remove', 'rm', 'update', 'up', 'publish', 'view', 'info', 'exec', 'dlx', 'create'].includes(sub)) {
      return { command: cleaned, status: 'ok' };
    }
    if (sub === 'run') {
      const script = words[1];
      if (script && hasScript(profile, script)) return { command: cleaned, status: 'ok' };
      return { command: cleaned, status: 'missing', detail: `Script "${script ?? ''}" is not defined in package.json.` };
    }
    if (['test', 't', 'start', 'build', 'lint', 'dev'].includes(sub)) {
      if (hasScript(profile, sub)) return { command: cleaned, status: 'ok' };
      if (tool === 'bun' && sub === 'test') return { command: cleaned, status: 'ok' };
      return { command: cleaned, status: 'missing', detail: `Script "${sub}" is not defined in package.json.` };
    }
    if (hasScript(profile, sub)) return { command: cleaned, status: 'ok' };
    return { command: cleaned, status: 'unverifiable' };
  }

  if (first === 'node' || first === 'tsx' || first === 'ts-node') {
    const file = cleaned.split(/\s+/)[1];
    if (file && (file.startsWith('.') || file.includes('/'))) {
      if (!exists(path.join(profile.root, file))) {
        return { command: cleaned, status: 'missing', detail: `File "${file}" does not exist.` };
      }
      return { command: cleaned, status: 'ok' };
    }
    return { command: cleaned, status: 'unverifiable' };
  }

  if (profile.bins.includes(first)) return { command: cleaned, status: 'ok' };
  if (ALLOWED_TOOLS.has(first)) return { command: cleaned, status: 'unverifiable' };
  return { command: cleaned, status: 'missing', detail: `"${first}" is not a package script, bin or known tool.` };
}

function checkCommands(file: string, text: string, profile: RepoProfile): Check[] {
  const checks: Check[] = [];
  const fence = /^```([a-zA-Z0-9_-]*)[^\n]*\n([\s\S]*?)^```/gm;
  let match: RegExpExecArray | null;
  while ((match = fence.exec(text))) {
    const lang = (match[1] || '').toLowerCase();
    if (!BASH_LANGS.has(lang)) continue;
    const startLine = lineAt(text, match.index);
    const rawLines = match[2].split('\n');
    const lines: Array<{ text: string; number: number }> = [];
    for (let index = 0; index < rawLines.length; index++) {
      let line = rawLines[index];
      const number = startLine + index + 1;
      while (line.trimEnd().endsWith('\\') && index + 1 < rawLines.length) {
        line = line.trimEnd().slice(0, -1) + ' ' + rawLines[++index].trim();
      }
      lines.push({ text: line, number });
    }
    lines.forEach(({ text: raw, number }) => {
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('>')) return;
      for (const command of splitCommands(line)) {
        if (/^\.{3,}$/.test(command) || command.includes('<your-')) continue;
        const result = classifyCommand(command, profile);
        const lineNumber = number;
        if (result.status === 'missing') {
          checks.push({
            id: `command:${file}:${lineNumber}`,
            status: 'fail',
            message: `Unknown command: ${command}`,
            detail: result.detail,
            file,
            line: lineNumber,
          });
        } else if (result.status === 'unverifiable') {
          checks.push({
            id: `command:${file}:${lineNumber}`,
            status: 'skip',
            message: `Unverifiable command: ${command}`,
            file,
            line: lineNumber,
          });
        } else {
          checks.push({
            id: `command:${file}:${lineNumber}`,
            status: 'pass',
            message: `Command exists: ${command}`,
            file,
            line: lineNumber,
          });
        }
      }
    });
  }
  return checks;
}

function isExternal(target: string): boolean {
  return /^(https?:|mailto:|tel:|data:|\/\/|#)/i.test(target);
}

function resolveLocalPath(root: string, source: string, target: string): string | null {
  const clean = target.split(/[?#]/)[0].trim();
  if (!clean || clean.startsWith('/') || isExternal(clean)) return null;
  const fromDoc = path.posix.normalize(path.posix.join(path.posix.dirname(source), clean));
  if (exists(path.join(root, fromDoc))) return fromDoc;
  const fromRoot = path.posix.normalize(clean);
  if (exists(path.join(root, fromRoot))) return fromRoot;
  return fromDoc;
}

function checkLinksAndImages(file: string, text: string, profile: RepoProfile): Check[] {
  const checks: Check[] = [];

  const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match: RegExpExecArray | null;
  while ((match = imageRegex.exec(text))) {
    const alt = match[1].trim();
    const src = match[2].split(/[?#]/)[0];
    if (!isExternal(src)) {
      const resolved = resolveLocalPath(profile.root, file, src) ?? src;
      if (!exists(path.join(profile.root, resolved))) {
        checks.push({ id: `image:${file}:${src}`, status: 'fail', message: `Missing image: ${src}`, file, line: lineAt(text, match.index) });
      } else {
        checks.push({ id: `image:${file}:${src}`, status: 'pass', message: `Image exists: ${src}`, file, line: lineAt(text, match.index) });
      }
    }
    if (!alt) {
      checks.push({ id: `image-alt:${file}:${src}`, status: 'warn', message: `Image has no alt text: ${src}`, file, line: lineAt(text, match.index) });
    }
  }

  const imgTag = /<img\b[^>]*\bsrc="([^"]+)"[^>]*>/gi;
  while ((match = imgTag.exec(text))) {
    const src = match[1].split(/[?#]/)[0];
    if (!isExternal(src)) {
      const resolved = resolveLocalPath(profile.root, file, src) ?? src;
      if (!exists(path.join(profile.root, resolved))) {
        checks.push({ id: `image:${file}:${src}`, status: 'fail', message: `Missing image: ${src}`, file, line: lineAt(text, match.index) });
      }
    }
  }

  const linkRegex = /(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  while ((match = linkRegex.exec(text))) {
    const target = match[2];
    if (isExternal(target)) continue;
    const clean = target.split(/[?#]/)[0];
    if (!clean || clean.includes('*') || clean.includes('{') || clean.includes('<')) continue;
    const resolved = resolveLocalPath(profile.root, file, clean);
    if (!resolved || !exists(path.join(profile.root, resolved))) {
      checks.push({ id: `link:${file}:${clean}`, status: 'warn', message: `Linked path not found: ${clean}`, file, line: lineAt(text, match.index) });
    }
  }

  const codePaths = /`([^`\n]+)`/g;
  while ((match = codePaths.exec(text))) {
    const candidate = match[1].trim();
    if (!/^[\w./-]+\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdx|yml|yaml|toml|css|scss|html|py|go|rs)$/.test(candidate)) continue;
    if (candidate.includes('*') || isExternal(candidate)) continue;
    const resolved = resolveLocalPath(profile.root, file, candidate);
    if (!resolved || !exists(path.join(profile.root, resolved))) {
      checks.push({ id: `path:${file}:${candidate}`, status: 'warn', message: `Referenced path not found: ${candidate}`, file, line: lineAt(text, match.index) });
    }
  }

  return checks;
}

function checkClaims(file: string, text: string, profile: RepoProfile): Check[] {
  const checks: Check[] = [];
  const lower = text.toLowerCase();

  if (/(zero|no)\s+(runtime\s+)?dependencies/.test(lower) && !profile.facts.zeroDependencies) {
    checks.push({
      id: `claim:zero-deps:${file}`,
      status: 'fail',
      message: 'README claims zero dependencies, but package.json lists dependencies.',
      file,
    });
  }

  if (/\btypescript\b/.test(lower) && !profile.facts.typescript) {
    checks.push({
      id: `claim:typescript:${file}`,
      status: 'warn',
      message: 'README mentions TypeScript, but no TypeScript signals were found.',
      file,
    });
  }

  if (profile.license && new RegExp(`\\b${profile.license.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) {
    checks.push({ id: `claim:license:${file}`, status: 'pass', message: `License matches ${profile.license}.`, file });
  } else if (profile.license && /^README(\.md|\.mdx)$/i.test(file)) {
    checks.push({ id: `claim:license:${file}`, status: 'warn', message: `README does not mention the ${profile.license} license.`, file });
  }

  const suspicious = text.match(/\b\d{4,}\+?\s+(users|stars|downloads|developers)\b/gi);
  if (suspicious) {
    checks.push({
      id: `claim:metrics:${file}`,
      status: 'warn',
      message: `Unverifiable metric claim: ${suspicious.slice(0, 3).join(', ')}`,
      file,
    });
  }

  return checks;
}

function checkVersions(file: string, text: string, profile: RepoProfile): Check[] {
  if (!profile.version) return [];
  const checks: Check[] = [];
  const claimed = new Set<string>();
  const versionPattern = /\bv?(\d+\.\d+\.\d+)\b/g;
  let match: RegExpExecArray | null;
  while ((match = versionPattern.exec(text))) claimed.add(match[1]);
  if (claimed.size === 0) return checks;
  if (claimed.has(profile.version)) {
    checks.push({ id: `version:${file}`, status: 'pass', message: `Version ${profile.version} matches package.json.`, file });
  } else {
    checks.push({
      id: `version:${file}`,
      status: 'warn',
      message: `README mentions ${[...claimed].join(', ')} but package.json says ${profile.version}.`,
      file,
    });
  }
  return checks;
}

function checkEnvDocs(file: string, profile: RepoProfile): Check[] {
  const checks: Check[] = [];
  for (const variable of profile.envVars) {
    if (variable.documented) {
      checks.push({ id: `env:${variable.name}`, status: 'pass', message: `Environment variable ${variable.name} is documented.`, file });
    } else {
      checks.push({
        id: `env:${variable.name}`,
        status: 'warn',
        message: `Environment variable ${variable.name} is used in code but not documented.`,
        detail: variable.files.slice(0, 3).join(', '),
        file,
      });
    }
  }
  return checks;
}

async function checkRemoteLinks(file: string, text: string): Promise<Check[]> {
  const checks: Check[] = [];
  const urls = new Set<string>();
  const regex = /https?:\/\/[^\s)"'<>]+/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text))) {
    const url = match[0].replace(/[.,;:]+$/, '');
    if (/img\.shields\.io|shields\.io|badge/i.test(url)) continue;
    urls.add(url);
  }
  for (const url of [...urls].slice(0, 25)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const response = await fetch(url, { method: 'HEAD', signal: controller.signal, redirect: 'follow' });
      clearTimeout(timer);
      checks.push({
        id: `remote:${url}`,
        status: response.status < 400 ? 'pass' : 'fail',
        message: response.status < 400 ? `Link responds: ${url}` : `Link failed (${response.status}): ${url}`,
        file,
      });
    } catch {
      checks.push({ id: `remote:${url}`, status: 'warn', message: `Could not check link: ${url}`, file });
    }
  }
  return checks;
}

function applyIgnore(checks: Check[], text: string, config?: AwesomeReadmeConfig): Check[] {
  const ignoreAll = /<!--\s*awesome-readme-ignore\s*-->/.test(text);
  const patterns = config?.verify.ignore ?? [];
  return checks.map((check) => {
    if (ignoreAll) return { ...check, status: 'skip', message: `Ignored: ${check.message}` };
    if (patterns.some((pattern) => check.id.includes(pattern) || check.message.includes(pattern))) {
      return { ...check, status: 'skip', message: `Ignored: ${check.message}` };
    }
    return check;
  });
}

export async function verifyDocs(
  root: string,
  profile: RepoProfile,
  options: VerifyOptions = {},
): Promise<VerifyResult> {
  const files = ['README.md', 'README.mdx', ...profile.docs.map((doc) => doc.path)]
    .filter((file, index, all) => all.indexOf(file) === index)
    .filter((file) => exists(path.join(root, file)));

  const checks: Check[] = [];
  if (files.length === 0) {
    checks.push({ id: 'readme:missing', status: 'fail', message: 'No README.md or docs found.' });
  }

  for (const file of files) {
    const text = readText(path.join(root, file));
    if (text === null) continue;
    const fileChecks: Check[] = [
      ...checkCommands(file, text, profile),
      ...checkLinksAndImages(file, text, profile),
      ...checkClaims(file, text, profile),
      ...checkVersions(file, text, profile),
    ];
    checks.push(...applyIgnore(fileChecks, text, options.config));
    if (options.network) checks.push(...(await checkRemoteLinks(file, text)));
  }

  const readme = files.find((file) => /^README(\.md|\.mdx)$/i.test(file));
  if (readme) {
    const readmeText = readText(path.join(root, readme)) ?? '';
    checks.push(...applyIgnore(checkEnvDocs(readme, profile), readmeText, options.config));
  }

  const summary = { pass: 0, fail: 0, warn: 0, skip: 0 };
  for (const check of checks) summary[check.status] += 1;

  return { ok: summary.fail === 0, checks, summary };
}

export function formatVerifyResult(result: VerifyResult): string {
  const lines: string[] = [];
  for (const check of result.checks) {
    const icon = check.status === 'pass' ? 'PASS' : check.status === 'fail' ? 'FAIL' : check.status === 'warn' ? 'WARN' : 'SKIP';
    const location = check.file ? ` ${check.file}${check.line ? ':' + check.line : ''}` : '';
    lines.push(`${icon}  ${check.message}${check.detail ? ` — ${check.detail}` : ''}${location}`);
  }
  lines.push('');
  lines.push(`pass ${result.summary.pass} · fail ${result.summary.fail} · warn ${result.summary.warn} · skip ${result.summary.skip}`);
  return lines.join('\n');
}
