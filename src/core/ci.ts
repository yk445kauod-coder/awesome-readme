import path from 'node:path';
import { ensureDir, writeText } from './fs.js';

export interface DocsWorkflowOptions {
  write?: boolean;
}

export interface DocsWorkflowResult {
  yaml: string;
  path?: string;
}

export function generateDocsWorkflow(rootInput: string, options: DocsWorkflowOptions = {}): DocsWorkflowResult {
  const root = path.resolve(rootInput);
  const yaml = [
    'name: Docs',
    '',
    'on:',
    '  push:',
    '    branches: [main]',
    '  pull_request:',
    '',
    'jobs:',
    '  docs:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - uses: actions/setup-node@v4',
    '        with:',
    '          node-version: 20',
    '          cache: npm',
    '      - run: npm ci',
    '      - run: npm run build',
    '      - run: npm test',
    '      - run: node ./dist/cli.js verify',
    '      - run: node ./dist/cli.js score',
    '',
  ].join('\n');
  const result: DocsWorkflowResult = { yaml };
  if (options.write) {
    const file = path.join(root, '.github', 'workflows', 'docs.yml');
    ensureDir(path.dirname(file));
    writeText(file, yaml);
    result.path = file;
  }
  return result;
}
