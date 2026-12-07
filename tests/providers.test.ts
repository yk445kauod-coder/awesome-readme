import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateAsset, listProviders } from '../src/assets/providers.js';
import { DEFAULT_CONFIG } from '../src/core/config.js';
import type { AwesomeReadmeConfig } from '../src/core/types.js';
import { cleanup, tempRepo } from './helpers.js';

function config(overrides: Partial<AwesomeReadmeConfig> = {}): AwesomeReadmeConfig {
  return { ...structuredClone(DEFAULT_CONFIG), ...overrides };
}

test('lists local and external providers', () => {
  const providers = listProviders(config());
  assert.ok(providers.some((provider) => provider.id === 'local-svg' && provider.configured));
  assert.ok(providers.some((provider) => provider.id === 'openai-image' && provider.privacy === 'sends-prompt'));
  assert.ok(!providers.some((provider) => provider.id === 'openai-image' && provider.configured));
});

test('generates a local hero without network', async (t) => {
  const root = tempRepo({ 'README.md': '# x\n' });
  t.after(() => cleanup(root));
  const result = await generateAsset(root, { kind: 'hero', style: 'minimal', meta: { name: 'x', tagline: 'y' } }, config());
  assert.ok(result.asset);
  assert.ok(fs.existsSync(path.join(root, result.asset.path)));
});

test('requires network for external providers', async (t) => {
  const root = tempRepo({ 'README.md': '# x\n' });
  t.after(() => cleanup(root));
  const result = await generateAsset(root, { kind: 'screenshot', url: 'https://example.com' }, config());
  assert.equal(result.requiresNetwork, true);
});

test('requires consent before an external call', async (t) => {
  const root = tempRepo({ 'README.md': '# x\n' });
  t.after(() => cleanup(root));
  const result = await generateAsset(
    root,
    { kind: 'screenshot', url: 'https://example.com' },
    config({ allowNetwork: true }),
  );
  assert.equal(result.requiresConsent, true);
  assert.ok(result.consent?.sends.includes('URL'));
});

test('enforces the cost cap', async (t) => {
  const root = tempRepo({ 'README.md': '# x\n' });
  t.after(() => cleanup(root));
  const result = await generateAsset(
    root,
    { kind: 'screenshot', url: 'https://example.com', confirm: true },
    config({ allowNetwork: true, maxCostUsd: 0 }),
  );
  assert.match(result.error ?? '', /exceeds/);
});

test('requires a key for a paid provider', async (t) => {
  const root = tempRepo({ 'README.md': '# x\n' });
  t.after(() => cleanup(root));
  const previous = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previous;
  });
  const result = await generateAsset(
    root,
    { kind: 'illustration', provider: 'openai-image', prompt: 'x', confirm: true },
    config({ allowNetwork: true, maxCostUsd: 1 }),
  );
  assert.match(result.error ?? '', /OPENAI_API_KEY/);
});
