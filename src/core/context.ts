import path from 'node:path';
import { readText, writeText } from './fs.js';
import { scanRepo } from './profile.js';

export interface AgentContextOptions {
  write?: boolean;
}

export interface AgentContextResult {
  markdown: string;
  path?: string;
}

export function generateAgentContext(rootInput: string, options: AgentContextOptions = {}): AgentContextResult {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const readme = readText(path.join(root, 'README.md')) ?? '';
  const name = readme.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '').trim() || profile.displayName || profile.name;
  const commands = profile.scripts.map((script) => `- \`${script.command}\` — ${script.name}`).join('\n');
  const structure = profile.files
    .filter((file) => !file.includes('node_modules'))
    .slice(0, 40)
    .map((file) => `- \`${file}\``)
    .join('\n');
  const docs = profile.docs.map((doc) => `- [${doc.path}](${doc.path})`).join('\n');
  const markdown = [
    '# AGENTS.md',
    '',
    '## Project',
    `${name} — ${profile.description}`,
    '',
    ...(readme ? ['## Read first', '`README.md`, then `docs/index.md`.', ''] : []),
    '## Commands',
    commands || '- No package scripts.',
    '',
    '## Structure',
    structure || '- No files detected.',
    '',
    '## Conventions',
    '- Sentence case, short active sentences.',
    '- No invented numbers; every metric must be true.',
    '- Use `awesome-readme verify` before shipping.',
    '',
    '## Verification',
    '```bash',
    'npm test',
    'node ./dist/cli.js verify',
    'node ./dist/cli.js score',
    '```',
    '',
    '## Docs',
    docs || '- No docs yet.',
    '',
    '## Motion',
    '- `awesome-readme motion --template launch --attach`',
    '- `awesome-readme motion poster`',
    '',
    '## MCP',
    '- 25 tools, including motion, doctor, changelog, llms and context.',
    '',
  ].join('\n');
  const result: AgentContextResult = { markdown };
  if (options.write) {
    const file = path.join(root, 'AGENTS.md');
    writeText(file, markdown);
    result.path = file;
  }
  return result;
}
