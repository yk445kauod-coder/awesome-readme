import test from 'node:test';
import assert from 'node:assert/strict';
import { doctorProject } from '../src/core/doctor.js';
import { generateChangelog } from '../src/core/changelog.js';

test('doctor reports repository readiness', async () => {
  const result = await doctorProject(process.cwd());
  assert.ok(result.checks.length >= 7);
  assert.equal(typeof result.score, 'number');
  assert.ok(result.checks.some((check) => check.id === 'readme'));
  assert.ok(result.checks.some((check) => check.id === 'motion'));
});

test('changelog groups conventional commits', () => {
  const result = generateChangelog(process.cwd(), { since: 'HEAD~5' });
  assert.ok(result.commits >= 0);
  assert.match(result.markdown, /# Changelog/);
  assert.equal(typeof result.sections, 'object');
});

import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { exists } from '../src/core/fs.js';
import { generateLlms } from '../src/core/llms.js';
import { generateAgentContext } from '../src/core/context.js';
import { generateDocsWorkflow } from '../src/core/ci.js';

test('llms index and full text', () => {
  const result = generateLlms(process.cwd());
  assert.match(result.index, /# Awesome README/);
  assert.match(result.index, /## Commands/);
  assert.match(result.full, /README/);
});

test('agent context has commands and verification', () => {
  const result = generateAgentContext(process.cwd());
  assert.match(result.markdown, /# AGENTS\.md/);
  assert.match(result.markdown, /## Verification/);
});

test('docs workflow is a valid GitHub Actions workflow', () => {
  const result = generateDocsWorkflow(process.cwd());
  assert.match(result.yaml, /name: Docs/);
  assert.match(result.yaml, /node \.\/dist\/cli\.js verify/);
});

test('doctor --fix writes missing agent files', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'awesome-readme-fix-'));
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'fix-fixture', version: '1.0.0', description: 'A fix fixture.', license: 'MIT' }, null, 2),
  );
  await writeFile(path.join(root, 'README.md'), '# Fix fixture\n\nA fix fixture.\n');
  const result = await doctorProject(root, { fix: true });
  assert.ok(result.written?.includes('llms.txt'));
  assert.ok(result.written?.includes('AGENTS.md'));
  assert.ok(exists(path.join(root, 'llms.txt')));
  assert.ok(exists(path.join(root, 'AGENTS.md')));
});
