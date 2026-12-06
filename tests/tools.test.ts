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
