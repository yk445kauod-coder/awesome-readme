import test from 'node:test';
import assert from 'node:assert/strict';
import { scanRepo } from '../src/core/profile.js';
import { cleanup, cliFiles, libraryFiles, monorepoFiles, tempRepo } from './helpers.js';

test('scans a library', (t) => {
  const root = tempRepo(libraryFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  assert.equal(profile.name, 'tiny-kit');
  assert.equal(profile.version, '1.2.3');
  assert.equal(profile.license, 'MIT');
  assert.equal(profile.language, 'TypeScript');
  assert.equal(profile.packageManager, 'npm');
  assert.ok(profile.kind.includes('library'));
  assert.equal(profile.facts.typescript, true);
  assert.equal(profile.facts.hasCi, true);
  assert.equal(profile.facts.zeroDependencies, true);
  assert.ok(profile.entryPoints.includes('dist/index.js'));
  assert.ok(profile.scripts.some((script) => script.name === 'build'));
  assert.ok(profile.examples.some((example) => example.lang === 'ts'));
});

test('detects a CLI from bin', (t) => {
  const root = tempRepo(cliFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  assert.ok(profile.kind.includes('cli'));
  assert.deepEqual(profile.bins, ['tiny-cli']);
  assert.equal(profile.language, 'JavaScript');
});

test('handles a repository without package.json', (t) => {
  const root = tempRepo({ 'README.md': '# loose\n', 'index.js': 'console.log(1);\n' });
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  assert.equal(profile.hasManifest, false);
  assert.ok(profile.kind.includes('unknown'));
  assert.equal(profile.language, 'JavaScript');
  assert.equal(profile.scripts.length, 0);
});

test('detects workspaces', (t) => {
  const root = tempRepo(monorepoFiles());
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  assert.ok(profile.kind.includes('monorepo'));
  assert.deepEqual(profile.workspaces, ['packages/*']);
  assert.equal(profile.private, true);
});

test('collects env vars and documentation state', (t) => {
  const root = tempRepo(
    libraryFiles({
      'src/env.ts': 'export const a = process.env.API_KEY; export const b = process.env.SECRET_TOKEN;\n',
      '.env.example': 'API_KEY=change-me\n',
    }),
  );
  t.after(() => cleanup(root));
  const profile = scanRepo(root);
  const api = profile.envVars.find((variable) => variable.name === 'API_KEY');
  const secret = profile.envVars.find((variable) => variable.name === 'SECRET_TOKEN');
  assert.ok(api?.documented);
  assert.equal(secret?.documented, false);
});
