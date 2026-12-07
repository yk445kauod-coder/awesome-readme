import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('greets a name', () => {
  const out = execFileSync('node', ['src/cli.js', '--name', 'Ada'], { encoding: 'utf8' });
  assert.equal(out.trim(), 'Hello, Ada!');
});
