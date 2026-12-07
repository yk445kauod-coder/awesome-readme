import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function tempRepo(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'awesome-readme-test-'));
  for (const [file, content] of Object.entries(files)) {
    const absolute = path.join(root, file);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content, 'utf8');
  }
  return root;
}

export function cleanup(root: string): void {
  fs.rmSync(root, { recursive: true, force: true });
}

export function libraryFiles(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'package.json': JSON.stringify(
      {
        name: 'tiny-kit',
        version: '1.2.3',
        description: 'A tiny kit for testing.',
        license: 'MIT',
        main: 'dist/index.js',
        types: 'dist/index.d.ts',
        scripts: { build: 'tsc', test: 'vitest run', lint: 'eslint .' },
        devDependencies: { typescript: '^5.0.0', vitest: '^2.0.0' },
        engines: { node: '>=20' },
      },
      null,
      2,
    ),
    'tsconfig.json': '{}',
    'src/index.ts': 'export const hello = (name: string) => `hello ${name}`;\n',
    'README.md': '# tiny-kit\n\n```ts\nimport { hello } from "tiny-kit";\nhello("world");\n```\n',
    LICENSE: 'MIT License\n\nCopyright (c) 2026\n',
    '.github/workflows/ci.yml': 'name: CI\non:\n  push:\n  pull_request:\n',
    'docs/guide.md': '# Guide\n',
    ...extra,
  };
}

export function cliFiles(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'package.json': JSON.stringify(
      {
        name: 'tiny-cli',
        version: '0.4.0',
        description: 'A tiny CLI.',
        license: 'MIT',
        bin: { 'tiny-cli': './bin/cli.js' },
        scripts: { start: 'node ./bin/cli.js' },
      },
      null,
      2,
    ),
    'bin/cli.js': '#!/usr/bin/env node\nconsole.log("hi");\n',
    'README.md': '# tiny-cli\n',
    LICENSE: 'MIT License\n',
    ...extra,
  };
}

export function monorepoFiles(): Record<string, string> {
  return {
    'package.json': JSON.stringify(
      { name: 'tiny-mono', version: '0.0.0', private: true, workspaces: ['packages/*'] },
      null,
      2,
    ),
    'packages/a/package.json': JSON.stringify({ name: '@tiny/a', version: '1.0.0' }),
    'packages/b/package.json': JSON.stringify({ name: '@tiny/b', version: '1.0.0' }),
    'README.md': '# tiny-mono\n',
  };
}
