import { primaryKind } from '../core/profile.js';
import { getTheme } from '../themes/index.js';
import type { RepoProfile, ThemeName } from '../core/types.js';
import {
  MOTION_PALETTE,
  type MotionCard,
  type MotionDemoSpec,
  type MotionPalette,
  type MotionScene,
  type MotionStat,
  type MotionTerminalLine,
} from './types.js';

export interface StoryboardOptions {
  title?: string;
  tagline?: string;
  meta?: string;
  caption?: string;
  theme?: ThemeName | string;
  template?: string;
  score?: number;
  verify?: { pass: number; fail: number; warn: number; skip: number };
  testCount?: number;
  mcpTools?: number;
  duration?: number;
  fps?: number;
  width?: number;
  height?: number;
  repoUrl?: string | null;
  palette?: Partial<MotionPalette>;
}

export interface MotionTemplate {
  id: string;
  label: string;
  description: string;
}

export const MOTION_TEMPLATES: MotionTemplate[] = [
  { id: 'auto', label: 'Auto', description: 'Title, terminal, stats, cards and score from repository facts.' },
  { id: 'launch', label: 'Launch', description: 'Title, terminal, a quick-start code scene, stats and score.' },
  { id: 'brag', label: 'Brag', description: 'A 20-second launch cut: hook, demo, proof, features and CTA. Inspired by latent-spaces/brag.' },
];

export function listMotionTemplates(): MotionTemplate[] {
  return MOTION_TEMPLATES;
}

function grade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function paletteFor(theme?: ThemeName | string, overrides?: Partial<MotionPalette>): MotionPalette {
  let base = MOTION_PALETTE;
  if (theme) {
    try {
      const palette = getTheme(theme as ThemeName).palette;
      base = {
        bg: '#05070d',
        panel: palette.cardDark,
        ink: palette.inkDark,
        muted: palette.mutedDark,
        line: palette.lineDark,
        accent: palette.accentDark,
        accent2: palette.accent,
        score: MOTION_PALETTE.score,
      };
    } catch {
      base = MOTION_PALETTE;
    }
  }
  return { ...base, ...overrides };
}

export function autoStoryboard(profile: RepoProfile, options: StoryboardOptions = {}): MotionDemoSpec {
  const kind = primaryKind(profile);
  const entry = profile.entryPoints.find((point) => /cli|bin/i.test(point));
  const runner = entry
    ? `node ${entry.replace(/^\.\//, '')}`
    : profile.bins[0] ?? `${profile.packageManager} run dev`;
  const title = options.title ?? profile.displayName;
  const tagline = options.tagline ?? profile.description ?? `${profile.displayName}, from repository to README.`;
  const repo = (options.repoUrl ?? profile.repoUrl ?? '').replace(/^https?:\/\//, '');
  const score = options.score;
  const verify = options.verify;
  const tests = options.testCount ?? profile.tests.files;
  const workflows = profile.ci.length;
  const mcpTools = options.mcpTools ?? (profile.bins.some((bin) => /mcp/i.test(bin)) ? 1 : 0);
  const meta = [
    profile.version ? `v${profile.version}` : null,
    profile.license,
    repo || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const scenes: MotionScene[] = [
    {
      kind: 'title',
      title,
      subtitle: tagline,
      ...(meta ? { meta } : {}),
      duration: 1.3,
    },
    {
      kind: 'terminal',
      title: 'One command, real checks',
      lines: [
        { text: `$ ${runner} init`, tone: 'prompt' },
        { text: '✔ README written to README.md', tone: 'ok' },
        { text: `  ${title} · ${profile.docs.length} docs · ${tests} tests`, tone: 'muted' },
        { text: `$ ${runner} verify`, tone: 'prompt' },
        {
          text: verify
            ? `pass ${verify.pass} · fail ${verify.fail} · warn ${verify.warn} · skip ${verify.skip}`
            : `${profile.tests.files} test files · ${workflows} workflows`,
          tone: 'info',
        },
        { text: `$ ${runner} score`, tone: 'prompt' },
        {
          text: score !== undefined ? `${score}/100  grade ${grade(score)}` : `0–100 score with concrete fixes`,
          tone: 'score',
        },
      ],
      duration: 2.8,
    },
  ];

  const stats: MotionStat[] = [
    { label: 'tests', value: String(tests), tone: 'info' },
    { label: 'workflows', value: String(workflows), tone: 'info' },
    { label: 'MCP tools', value: String(mcpTools), tone: 'info' },
    { label: 'score', value: score !== undefined ? String(score) : '100', tone: 'score' },
  ];
  scenes.push({ kind: 'stats', title: 'What ships', stats, duration: 1.8 });

  const cards: MotionCard[] = [
    { title: 'Scan', body: 'Manifests, scripts, bins, env vars, tests, CI and images.' },
    { title: 'Plan', body: 'Theme, sections, badges, hero and social card.' },
    { title: 'Verify', body: 'Commands, paths, images, package version and claims.' },
  ];
  scenes.push({ kind: 'cards', title: 'How it works', cards, duration: 2.1 });

  scenes.push({
    kind: 'score',
    title: 'Ship docs your agent can trust',
    value: score ?? 100,
    grade: grade(score ?? 100),
    notes: [
      'Local SVG assets',
      'No network calls by default',
      `${mcpTools} MCP tools`,
    ],
    duration: 1.7,
  });

  return {
    version: 1,
    title,
    tagline,
    ...(meta ? { meta } : {}),
    width: options.width ?? 1200,
    height: options.height ?? 630,
    fps: options.fps ?? 12,
    duration: options.duration ?? scenes.reduce((sum, scene) => sum + (scene.duration ?? 0), 0),
    palette: paletteFor(options.theme, options.palette),
    scenes,
    caption: options.caption ?? 'Generated with Awesome README motion — a storyboard from repository facts.',
  };
}

export function templateStoryboard(
  template: string | undefined,
  profile: RepoProfile,
  options: StoryboardOptions = {},
): MotionDemoSpec {
  const base = autoStoryboard(profile, options);
  if (!template || template === 'auto' || template === 'default') return base;
  if (template === 'launch') {
    const example = profile.examples[0];
    const command = profile.scripts.find((script) => /start|dev|serve/i.test(script.name))?.command ?? profile.scripts[0]?.command;
    const lines = (example?.code ?? command ?? 'npm install')
      .split('\n')
      .map((line) => line.trimEnd())
      .filter(Boolean)
      .slice(0, 8);
    const scenes = base.scenes.filter((scene) => scene.kind !== 'cards');
    scenes.splice(2, 0, {
      kind: 'code',
      title: 'Quick start',
      language: example?.lang ?? 'bash',
      lines,
      duration: 2.2,
    });
    return { ...base, scenes, caption: 'Launch storyboard — generated with Awesome README motion.' };
  }
  if (template === 'brag') {
    const score = options.score ?? 100;
    const tests = options.testCount ?? profile.tests.files;
    const mcpTools = options.mcpTools ?? 0;
    const meta = [profile.version ? `v${profile.version}` : null, profile.license].filter(Boolean).join(' · ');
    const runner = profile.bins[0] ?? `${profile.packageManager} run dev`;
    const scenes: MotionScene[] = [
      { kind: 'title', title: options.title ?? profile.displayName, subtitle: 'You built it. Now brag.', ...(meta ? { meta } : {}), duration: 3 },
      {
        kind: 'terminal', title: 'One command', duration: 5,
        lines: [
          { text: `$ ${runner} init`, tone: 'prompt' },
          { text: '✔ README written from facts', tone: 'ok' },
          { text: `$ ${runner} verify`, tone: 'prompt' },
          { text: `pass ${options.verify?.pass ?? 0} · fail ${options.verify?.fail ?? 0}`, tone: 'info' },
          { text: `$ ${runner} score`, tone: 'prompt' },
          { text: `${score}/100  grade ${grade(score)}`, tone: 'score' },
        ],
      },
      {
        kind: 'stats', title: 'The proof', duration: 4,
        stats: [
          { label: 'tests', value: String(tests), tone: 'info' },
          { label: 'MCP tools', value: String(mcpTools), tone: 'info' },
          { label: 'score', value: String(score), tone: 'score' },
          { label: 'license', value: profile.license ?? 'MIT', tone: 'muted' },
        ],
      },
      {
        kind: 'cards', title: 'The launch cut', duration: 4,
        cards: [
          { title: 'Hook', body: 'A title that says what it is and why it matters.' },
          { title: 'Demo', body: 'One command, real output, no invented numbers.' },
          { title: 'Proof', body: 'Tests, workflows and a score your agent can trust.' },
        ],
      },
      {
        kind: 'score', title: 'Ready to share', value: score, grade: grade(score), duration: 4,
        notes: ['Launch video', 'Music and voice optional', 'External provider optional'],
      },
    ];
    return { ...base, title: profile.displayName, tagline: 'You built it. Now brag.', scenes, duration: 20, caption: 'Brag launch cut — storyboard from repository facts. Music/voice via latent-spaces/brag or letsbrag.app.' };
  }
  return base;
}
