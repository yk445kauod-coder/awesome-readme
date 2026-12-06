import test from 'node:test';
import assert from 'node:assert/strict';
import { version } from '../src/index.js';

test('package exports a semver version', () => {
  assert.match(version, /^\d+\.\d+\.\d+$/);
});
