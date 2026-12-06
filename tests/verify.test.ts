import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyDocs } from '../src/core/verify.js';
import { scanRepo } from '../src/core/profile.js';
import { cleanup, tempRepo } from './helpers.js';

const pkg = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ name: 'v', version: '1.0.0', license: 'MIT', scripts: { build: 'tsc', test: 'node --test' }, ...extra });

test('passes a clean README', async (t) => {
  const root = tempRepo({
    'package.json': pkg(),
    'README.md': '# v\n\n## Install\n\n```bash\nnpm install\nnpm run build\nnpm test\ndocker run x\n```\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, true);
  assert.ok(result.checks.some((check) => check.status === 'skip' && check.message.includes('docker')));
});

test('fails an unknown package script', async (t) => {
  const root = tempRepo({
    'package.json': pkg(),
    'README.md': '# v\n\n```bash\nnpm run does-not-exist\n```\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, false);
  assert.ok(result.checks.some((check) => check.status === 'fail' && check.message.includes('does-not-exist')));
});

test('fails a false zero-dependency claim', async (t) => {
  const root = tempRepo({
    'package.json': pkg({ dependencies: { leftpad: '1.0.0' } }),
    'README.md': '# v\n\nZero dependencies, forever.\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, false);
  assert.ok(result.checks.some((check) => check.id.includes('zero-deps')));
});

test('joins bash line continuations', async (t) => {
  const root = tempRepo({
    'package.json': pkg({ bin: { v: './dist/cli.js' } }),
    'README.md': '# v\n\n```bash\nv --allow-network \\\n  --max-cost 0.10 assets generate hero\n```\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, true);
  assert.ok(result.checks.some((check) => check.status === 'pass' && check.message.includes('v --allow-network')));
});

test('fails a missing local image', async (t) => {
  const root = tempRepo({
    'package.json': pkg(),
    'README.md': '# v\n\n![demo](assets/missing.png)\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, false);
  assert.ok(result.checks.some((check) => check.status === 'fail' && check.message.includes('Missing image')));
});

test('warns about an undocumented environment variable', async (t) => {
  const root = tempRepo({
    'package.json': pkg(),
    'src/index.js': 'const key = process.env.SECRET_KEY;\n',
    'README.md': '# v\n',
  });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.ok(result.checks.some((check) => check.status === 'warn' && check.message.includes('SECRET_KEY')));
});

test('missing README fails', async (t) => {
  const root = tempRepo({ 'package.json': pkg() });
  t.after(() => cleanup(root));
  const result = await verifyDocs(root, scanRepo(root));
  assert.equal(result.ok, false);
  assert.ok(result.checks.some((check) => check.id === 'readme:missing'));
});
