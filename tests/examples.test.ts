import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

test('the real example CLI runs', () => {
  const out = execFileSync('node', ['examples/real/src/cli.js', '--name', 'Ada'], { encoding: 'utf8' });
  assert.equal(out.trim(), 'Hello, Ada!');
});

test('the real example has a runnable script and MCP client', () => {
  assert.ok(existsSync('examples/real/run.sh'));
  assert.ok(existsSync('examples/mcp-client/client.mjs'));
});
