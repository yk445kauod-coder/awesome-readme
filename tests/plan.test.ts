import test from 'node:test';
import assert from 'node:assert/strict';
import { planReadme } from '../src/core/plan.js';
import { scanRepo } from '../src/core/profile.js';
import { cleanup, cliFiles, libraryFiles, tempRepo } from './helpers.js';

test('plans a library with an editorial theme and real sections', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  assert.equal(plan.theme, 'editorial');
  assert.ok(plan.badges.some((badge) => badge.id === 'license'));
  assert.ok(plan.badges.some((badge) => badge.id === 'version'));
  assert.ok(!plan.badges.some((badge) => badge.id === 'npm'));
  assert.ok(plan.sections.some((section) => section.id === 'install'));
  assert.ok(plan.sections.some((section) => section.id === 'highlights'));
  assert.ok(plan.sections.some((section) => section.id === 'development'));
  assert.ok(plan.sections.some((section) => section.id === 'quickstart'));
  assert.ok(!plan.sections.some((section) => section.id === 'demo'));
});

test('plans a CLI with a terminal theme', (t) => {
  const root = tempRepo(cliFiles());
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  assert.equal(plan.theme, 'terminal');
  assert.ok(plan.sections.some((section) => section.id === 'install'));
});

test('empty repository gets a useful plan without invented install steps', (t) => {
  const root = tempRepo({ 'README.md': '# loose\n' });
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  assert.equal(plan.theme, 'minimal');
  assert.ok(plan.sections.some((section) => section.id === 'why'));
  assert.ok(!plan.sections.some((section) => section.id === 'install'));
});

test('plans are serializable', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  const roundTrip = JSON.parse(JSON.stringify(plan));
  assert.deepEqual(roundTrip, plan);
});

test('uses a demo image as the top image', (t) => {
  const root = tempRepo(
    libraryFiles({
      'docs/assets/demo.gif': 'GIF89a',
      'docs/assets/hero.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  );
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  assert.equal(plan.hero.assetId, 'demo');
  assert.ok(plan.sections.some((section) => section.kind === 'asset' && section.asset === 'docs/assets/demo.gif'));
});

test('plans an MCP server section for an MCP bin', (t) => {
  const root = tempRepo({
    'package.json': JSON.stringify({
      name: 'tiny-mcp',
      version: '1.0.0',
      description: 'A tiny MCP server.',
      license: 'MIT',
      bin: { 'tiny-mcp': './mcp.js' },
      scripts: { build: 'tsc' },
    }),
    'mcp.js': '#!/usr/bin/env node\n',
    'README.md': '# tiny-mcp\n',
    LICENSE: 'MIT\n',
  });
  t.after(() => cleanup(root));
  const plan = planReadme(scanRepo(root));
  assert.ok(plan.sections.some((section) => section.id === 'mcp'));
});
