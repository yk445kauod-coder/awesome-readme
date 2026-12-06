import path from 'node:path';
import { readText, writeText } from './fs.js';
import { scanRepo } from './profile.js';

export interface LlmsOptions {
  write?: boolean;
}

export interface LlmsResult {
  index: string;
  full: string;
  indexPath?: string;
  fullPath?: string;
}

function docTitle(text: string, fallback: string): string {
  const html = text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '').trim();
  const md = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
  return html || md || fallback;
}

export function generateLlms(rootInput: string, options: LlmsOptions = {}): LlmsResult {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const readme = readText(path.join(root, 'README.md')) ?? '';
  const title = docTitle(readme, profile.displayName || profile.name);
  const docs = profile.docs.map((doc) => {
    const text = readText(path.join(root, doc.path)) ?? '';
    return { path: doc.path, title: docTitle(text, path.basename(doc.path)), text };
  });
  const commands = profile.scripts.slice(0, 8).map((script) => `- \`${script.command}\` — ${script.name}`);
  const index = [
    `# ${title}`,
    '',
    `> ${profile.description}`,
    '',
    '## Docs',
    ...docs.map((doc) => `- [${doc.title}](${doc.path})`),
    '',
    '## Commands',
    ...(commands.length > 0 ? commands : ['- No package scripts.']),
    '',
    '## Agent notes',
    '- Run `awesome-readme verify` before shipping.',
    '- Run `awesome-readme score` and aim for 100/100.',
    ...(profile.repoUrl ? [`- Repository: ${profile.repoUrl}`] : []),
    '',
  ].join('\n');
  const full = [`# ${title}`, '', readme, ...docs.map((doc) => `\n---\n\n# ${doc.title}\n\n${doc.text}`)].join('\n\n');
  const result: LlmsResult = { index, full };
  if (options.write) {
    const indexPath = path.join(root, 'llms.txt');
    const fullPath = path.join(root, 'llms-full.txt');
    writeText(indexPath, index);
    writeText(fullPath, full);
    result.indexPath = indexPath;
    result.fullPath = fullPath;
  }
  return result;
}
