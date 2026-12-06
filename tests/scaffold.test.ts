import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { scaffoldDocs } from '../src/docs/scaffold.js';
import { scanRepo } from '../src/core/profile.js';
import { cleanup, libraryFiles, tempRepo } from './helpers.js';

test('scaffolds a docs folder without placeholders', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const result = scaffoldDocs(root, scanRepo(root), { framework: 'mintlify' });
  assert.ok(result.files.includes('docs/index.md'));
  assert.ok(result.files.includes('docs/quickstart.md'));
  assert.ok(result.files.includes('docs/configuration.md'));
  assert.ok(result.files.includes('docs/api.md'));
  assert.ok(result.files.includes('docs/contributing.md'));
  assert.ok(result.files.includes('docs.json'));

  const combined = result.files
    .map((file) => fs.readFileSync(path.join(root, file), 'utf8'))
    .join('\n');
  assert.doesNotMatch(combined, /\bTODO\b|\bTBD\b|<your-/i);
  assert.match(combined, /tiny-kit/);
});

test('does not overwrite existing docs without force', (t) => {
  const root = tempRepo(libraryFiles({ 'docs/index.md': 'KEEP ME\n' }));
  t.after(() => cleanup(root));
  const result = scaffoldDocs(root, scanRepo(root));
  assert.ok(result.skipped.includes('docs/index.md'));
  assert.equal(fs.readFileSync(path.join(root, 'docs/index.md'), 'utf8'), 'KEEP ME\n');
});
