import test from 'node:test';
import assert from 'node:assert/strict';
import { renderReadme } from '../src/core/render.js';
import { planReadme } from '../src/core/plan.js';
import { scanRepo } from '../src/core/profile.js';
import { plannedAssetPaths } from '../src/assets/build.js';
import { getTheme } from '../src/themes/index.js';
import { cleanup, libraryFiles, tempRepo } from './helpers.js';

test('renders a GitHub-native README', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const plan = planReadme(profile);
  const markdown = renderReadme(plan, getTheme(plan.theme), plannedAssetPaths(plan), { repoUrl: profile.repoUrl });
  assert.match(markdown, /<h1 align="center">/);
  assert.match(markdown, /<picture>/);
  assert.match(markdown, /## Install/);
  assert.match(markdown, /```bash/);
  assert.match(markdown, /## Highlights/);
  assert.match(markdown, /<details>/);
  assert.match(markdown, /## Development/);
  assert.match(markdown, /npm install tiny-kit/);
  assert.doesNotMatch(markdown, /<script/i);
  assert.doesNotMatch(markdown, /\d{4}-\d{2}-\d{2}T/);
});

test('render is deterministic', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const plan = planReadme(profile);
  const assets = plannedAssetPaths(plan);
  const first = renderReadme(plan, getTheme(plan.theme), assets);
  const second = renderReadme(plan, getTheme(plan.theme), assets);
  assert.equal(first, second);
});

test('escapes pipes in table cells', (t) => {
  const root = tempRepo(libraryFiles({ 'package.json': JSON.stringify({ name: 'x', version: '1.0.0', scripts: { 'a|b': 'echo a|b' } }) }));
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const plan = planReadme(profile);
  const markdown = renderReadme(plan, getTheme(plan.theme), plannedAssetPaths(plan));
  assert.match(markdown, /a\\\|b/);
});
