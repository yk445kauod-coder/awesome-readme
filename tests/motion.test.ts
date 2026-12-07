import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scanRepo } from '../src/core/profile.js';
import { findChromium } from '../src/motion/gif.js';
import { renderMotionHtml } from '../src/motion/html.js';
import { detachMotionDemo, listMotionTemplates, makeMotionDemo, validateMotionDemo } from '../src/motion/pipeline.js';
import { autoStoryboard, templateStoryboard } from '../src/motion/storyboard.js';
import { renderMotionSvg } from '../src/motion/svg.js';
import { MOTION_PALETTE, normalizeMotionSpec } from '../src/motion/types.js';

test('auto storyboard uses repository facts', () => {
  const profile = scanRepo(process.cwd());
  const spec = autoStoryboard(profile, {
    score: 100,
    testCount: 41,
    mcpTools: 16,
    verify: { pass: 50, fail: 0, warn: 0, skip: 7 },
  });
  assert.equal(spec.scenes.length, 5);
  const terminal = spec.scenes[1];
  assert.equal(terminal.kind, 'terminal');
  if (terminal.kind !== 'terminal') throw new Error('expected a terminal scene');
  assert.ok(terminal.lines.some((line) => line.text.includes('41 tests')));
  assert.ok(terminal.lines.some((line) => line.text.includes('pass 50')));
});

test('normalizes and scales scenes to the requested duration', () => {
  const spec = normalizeMotionSpec({
    title: 'Motion',
    scenes: [
      { kind: 'title', title: 'Motion', duration: 1 },
      { kind: 'score', value: 80, duration: 1 },
    ],
    duration: 4,
    fps: 5,
  });
  assert.equal(spec.scenes.length, 2);
  assert.ok(Math.abs(spec.duration - 4) < 0.01);
  assert.equal(spec.palette.accent, MOTION_PALETTE.accent);
  assert.equal(spec.fps, 5);
});

test('rejects empty storyboards', () => {
  assert.throws(() => normalizeMotionSpec({ scenes: [] }), /at least one scene/);
});

test('renders an animated SVG and a player', () => {
  const spec = normalizeMotionSpec({
    title: 'Motion',
    scenes: [
      { kind: 'title', title: 'Motion' },
      { kind: 'score', value: 100, grade: 'A' },
    ],
    duration: 2,
  });
  const svg = renderMotionSvg(spec);
  assert.match(svg, /<svg/);
  assert.match(svg, /scene-0/);
  assert.match(svg, /prefers-reduced-motion/);
  const html = renderMotionHtml(spec);
  assert.match(html, /__motion/);
  assert.match(html, /query\.has\('t'\)/);
  assert.match(html, /Pause/);
});

test('renders and attaches a motion demo', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'awesome-readme-motion-'));
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify(
      {
        name: 'motion-fixture',
        version: '1.0.0',
        description: 'A motion fixture with a real README.',
        license: 'MIT',
        scripts: { test: 'echo ok' },
      },
      null,
      2,
    ),
  );
  await writeFile(
    path.join(root, 'README.md'),
    '# Motion fixture\n\nA motion fixture with a real README.\n\n## Install\n\n```bash\nnpm install\n```\n\n## Usage\n\n```js\nconsole.log("ok");\n```\n',
  );
  const result = await makeMotionDemo(root, {
    formats: ['svg', 'html'],
    attach: true,
    title: 'Motion fixture',
    score: 90,
    testCount: 3,
    mcpTools: 1,
    verify: { pass: 2, fail: 0, warn: 0, skip: 0 },
  });
  assert.ok(result.svgPath);
  assert.ok(result.htmlPath);
  assert.ok(result.readme);
  const readme = await readFile(path.join(root, 'README.md'), 'utf8');
  assert.match(readme, /## Motion demo/);
  assert.match(readme, /motion-demo\.svg/);
  const plan = JSON.parse(await readFile(path.join(root, '.awesome-readme', 'readme.json'), 'utf8')) as {
    sections: { id: string }[];
  };
  assert.ok(plan.sections.some((section) => section.id === 'motion-demo'));
});

test('encodes a GIF when Chromium is available', async (t) => {
  if (!findChromium()) {
    t.skip('Chromium is not available');
    return;
  }
  const root = await mkdtemp(path.join(tmpdir(), 'awesome-readme-motion-gif-'));
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'motion-gif-fixture', version: '1.0.0', description: 'A GIF fixture.', license: 'MIT' }, null, 2),
  );
  await writeFile(path.join(root, 'README.md'), '# GIF fixture\n\nA GIF fixture.\n');
  const result = await makeMotionDemo(root, {
    formats: ['gif'],
    title: 'GIF fixture',
    duration: 2,
    fps: 2,
    score: 80,
    testCount: 1,
    mcpTools: 1,
    verify: { pass: 1, fail: 0, warn: 0, skip: 0 },
  });
  assert.ok(result.gifPath);
  const buffer = await readFile(path.join(root, result.gifPath));
  assert.equal(buffer.subarray(0, 6).toString(), 'GIF89a');
});

test('launch template adds a code scene', () => {
  const profile = scanRepo(process.cwd());
  const spec = templateStoryboard('launch', profile, { score: 100, testCount: 47, mcpTools: 22 });
  const code = spec.scenes.find((scene) => scene.kind === 'code');
  assert.ok(code);
  if (code?.kind !== 'code') throw new Error('expected a code scene');
  assert.ok(code.lines.length > 0);
  assert.ok(listMotionTemplates().some((template) => template.id === 'launch'));
});

test('validates storyboards', () => {
  assert.equal(validateMotionDemo({ scenes: [] }).ok, false);
  assert.equal(validateMotionDemo({ scenes: [{ kind: 'title', title: 'X' }] }).ok, true);
});

test('detaches the motion demo section', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'awesome-readme-detach-'));
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'detach-fixture', version: '1.0.0', description: 'A detach fixture.', license: 'MIT' }, null, 2),
  );
  await writeFile(path.join(root, 'README.md'), '# Detach fixture\n\nA detach fixture.\n');
  await makeMotionDemo(root, { formats: ['svg'], attach: true, title: 'Detach', score: 80, testCount: 1, mcpTools: 1 });
  const result = detachMotionDemo(root);
  assert.equal(result.removed, true);
  const readme = await readFile(path.join(root, 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /Motion demo/);
});

test('renders a poster when Chromium is available', async (t) => {
  if (!findChromium()) {
    t.skip('Chromium is not available');
    return;
  }
  const root = await mkdtemp(path.join(tmpdir(), 'awesome-readme-poster-'));
  await writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'poster-fixture', version: '1.0.0', description: 'A poster fixture.', license: 'MIT' }, null, 2),
  );
  await writeFile(path.join(root, 'README.md'), '# Poster fixture\n\nA poster fixture.\n');
  const result = await makeMotionDemo(root, {
    formats: ['html', 'poster'],
    title: 'Poster fixture',
    duration: 2,
    fps: 2,
    score: 80,
    testCount: 1,
    mcpTools: 1,
  });
  assert.ok(result.posterPath);
  const buffer = await readFile(path.join(root, result.posterPath!));
  assert.equal(buffer.subarray(1, 4).toString(), 'PNG');
});
