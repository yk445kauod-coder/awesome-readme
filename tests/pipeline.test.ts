import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { initProject, scoreProject, verifyProject } from '../src/core/pipeline.js';
import { cleanup, libraryFiles, tempRepo } from './helpers.js';

test('init writes README, plan, assets and preview', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const result = initProject(root);
  assert.ok(fs.existsSync(path.join(root, 'README.md')));
  assert.ok(fs.existsSync(path.join(root, '.awesome-readme/readme.json')));
  assert.ok(fs.existsSync(path.join(root, '.awesome-readme/assets.json')));
  assert.ok(fs.existsSync(path.join(root, '.awesome-readme/assets/hero-light.svg')));
  assert.ok(fs.existsSync(path.join(root, '.awesome-readme/preview.html')));
  assert.match(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), /tiny-kit/);
  assert.ok(result.plan.badges.some((badge) => badge.id === 'score'));
  assert.match(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), /badge-score\.svg/);
  assert.ok(result.plan.sections.length > 0);
});

test('the generated README passes its own verifier', async (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  initProject(root);
  const result = await verifyProject(root);
  if (!result.ok) {
    const failures = result.checks.filter((check) => check.status === 'fail');
    assert.fail(`verify failed: ${failures.map((check) => check.message).join('; ')}`);
  }
  assert.equal(result.ok, true);
});

test('scores the generated README well', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  initProject(root);
  const score = scoreProject(root);
  assert.ok(score.score >= 80, `score ${score.score}`);
  const plan = JSON.parse(fs.readFileSync(path.join(root, '.awesome-readme/readme.json'), 'utf8')) as {
    badges: { id: string; value: string }[];
  };
  const badge = plan.badges.find((entry) => entry.id === 'score');
  assert.equal(badge?.value, `${score.score}/100`);
});
