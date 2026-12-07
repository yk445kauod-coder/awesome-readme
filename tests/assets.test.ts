import test from 'node:test';
import assert from 'node:assert/strict';
import { renderHero } from '../src/assets/hero.js';
import { renderSocial } from '../src/assets/social.js';
import { renderBadge } from '../src/assets/badge.js';
import { getTheme } from '../src/themes/index.js';
import { buildLocalAssets } from '../src/assets/build.js';
import { readManifest } from '../src/assets/manifest.js';
import { scanRepo } from '../src/core/profile.js';
import { planReadme } from '../src/core/plan.js';
import { cleanup, libraryFiles, tempRepo } from './helpers.js';

test('hero SVG is valid, script-free and deterministic', () => {
  const theme = getTheme('editorial');
  const options = { name: 'tiny-kit', tagline: 'A tiny kit.', version: '1.2.3', repoUrl: 'https://github.com/a/b' };
  const first = renderHero(theme, options, 'light');
  const second = renderHero(theme, options, 'light');
  assert.match(first, /^<svg /);
  assert.match(first, /<\/svg>$/);
  assert.doesNotMatch(first, /<script/i);
  assert.equal(first, second);
});

test('all five hero styles render', () => {
  for (const name of ['minimal', 'bold', 'terminal', 'editorial', 'playful'] as const) {
    const svg = renderHero(getTheme(name), { name: 'x', tagline: 'y' }, 'dark');
    assert.match(svg, /^<svg /);
    assert.doesNotMatch(svg, /<script/i);
  }
});

test('social preview is 1280x640', () => {
  const svg = renderSocial(getTheme('bold'), { name: 'x', tagline: 'y' });
  assert.match(svg, /width="1280"/);
  assert.match(svg, /height="640"/);
});

test('badge is self-contained', () => {
  const svg = renderBadge({ label: 'license', value: 'MIT', color: '#16a34a' });
  assert.match(svg, /^<svg /);
  assert.match(svg, /MIT/);
});

test('buildLocalAssets writes hero, social, badges and a manifest', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const plan = planReadme(profile);
  const result = buildLocalAssets(root, profile, plan);
  assert.equal(result.paths.heroLight, '.awesome-readme/assets/hero-light.svg');
  assert.ok(result.assets.some((asset) => asset.id === 'hero-light'));
  assert.ok(result.assets.some((asset) => asset.id === 'social'));
  assert.ok(result.assets.some((asset) => asset.id.startsWith('badge-')));
  const manifest = readManifest(root);
  assert.ok(manifest.length >= 3);
});

test('skips hero art when the demo image is the top', (t) => {
  const root = tempRepo(libraryFiles({ 'docs/assets/demo.gif': 'GIF89a' }));
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const plan = planReadme(profile);
  assert.equal(plan.hero.assetId, 'demo');
  const result = buildLocalAssets(root, profile, plan);
  assert.equal(result.paths.heroLight, undefined);
  assert.ok(result.assets.every((asset) => asset.kind !== 'hero'));
  assert.ok(result.assets.some((asset) => asset.kind === 'social'));
});
