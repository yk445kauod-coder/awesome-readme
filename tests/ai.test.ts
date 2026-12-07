import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDraftPrompt, validateDraft } from '../src/core/ai.js';

const profile = {
  name: 'demo', displayName: 'Demo', description: 'A demo project.', version: '1.0.0', license: 'MIT',
  packageManager: 'npm', scripts: [], bins: [], envVars: [], tests: { framework: null, files: 0 },
  ci: [], docs: [], examples: [], repoUrl: null, files: [],
} as any;

test('the draft prompt is grounded in facts', () => {
  const prompt = buildDraftPrompt(profile, '# Demo', 'Install');
  assert.match(prompt, /Use ONLY the facts/);
  assert.match(prompt, /Do not invent/);
  assert.match(prompt, /Install/);
  assert.match(prompt, /A demo project/);
});

test('validateDraft strips a markdown fence', () => {
  assert.equal(validateDraft('```markdown\n# Demo\n```'), '# Demo');
});

test('validateDraft rejects secrets', () => {
  assert.throws(() => validateDraft('ghp_abc123'), /secret/);
});
