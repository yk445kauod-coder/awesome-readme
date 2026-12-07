export type MotionTone = 'text' | 'prompt' | 'ok' | 'info' | 'muted' | 'score';

export interface MotionTerminalLine {
  text: string;
  tone?: MotionTone;
}

export interface MotionStat {
  label: string;
  value: string;
  tone?: MotionTone;
}

export interface MotionCard {
  title: string;
  body: string;
}

export type MotionScene =
  | { kind: 'title'; title: string; subtitle?: string; meta?: string; duration?: number }
  | { kind: 'terminal'; title?: string; lines: MotionTerminalLine[]; duration?: number }
  | { kind: 'stats'; title?: string; stats: MotionStat[]; duration?: number }
  | { kind: 'cards'; title?: string; cards: MotionCard[]; duration?: number }
  | { kind: 'code'; title?: string; language?: string; lines: string[]; duration?: number }
  | { kind: 'score'; title?: string; value: number; grade?: string; notes?: string[]; duration?: number };

export interface MotionPalette {
  bg: string;
  panel: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accent2: string;
  score: string;
}

export interface MotionDemoSpec {
  version: 1;
  title: string;
  tagline: string;
  meta?: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  palette: MotionPalette;
  scenes: MotionScene[];
  caption?: string;
}

export interface MotionSceneTiming {
  scene: MotionScene;
  start: number;
  duration: number;
}

export interface NormalizedMotionSpec extends Omit<MotionDemoSpec, 'scenes' | 'duration'> {
  duration: number;
  scenes: MotionSceneTiming[];
}

export interface MotionDefaults {
  title?: string;
  tagline?: string;
  meta?: string;
  caption?: string;
  width?: number;
  height?: number;
  fps?: number;
  duration?: number;
  palette?: Partial<MotionPalette>;
}

export const MOTION_PALETTE: MotionPalette = {
  bg: '#05070d',
  panel: '#0b1220',
  ink: '#e5e7eb',
  muted: '#94a3b8',
  line: '#1f2937',
  accent: '#a3e635',
  accent2: '#22d3ee',
  score: '#f472b6',
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function text(value: unknown, fallback = '', max = 240): string {
  if (typeof value !== 'string') return fallback;
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + '…' : clean;
}

function number(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function color(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : fallback;
}

function tone(value: unknown): MotionTone | undefined {
  return ['text', 'prompt', 'ok', 'info', 'muted', 'score'].includes(String(value)) ? (value as MotionTone) : undefined;
}

function normalizeScene(value: unknown): MotionScene | null {
  const raw = record(value);
  const kind = String(raw.kind ?? '');
  const duration = typeof raw.duration === 'number' ? raw.duration : undefined;
  if (kind === 'title') {
    const title = text(raw.title);
    if (!title) return null;
    return {
      kind,
      title,
      ...(text(raw.subtitle) ? { subtitle: text(raw.subtitle) } : {}),
      ...(text(raw.meta) ? { meta: text(raw.meta) } : {}),
      ...(duration ? { duration } : {}),
    };
  }
  if (kind === 'terminal') {
    const lines = Array.isArray(raw.lines)
      ? raw.lines
          .map((line) => {
            const item = record(line);
            const value = text(item.text);
            return value ? { text: value, ...(tone(item.tone) ? { tone: tone(item.tone) } : {}) } : null;
          })
          .filter((line): line is MotionTerminalLine => Boolean(line))
          .slice(0, 12)
      : [];
    if (lines.length === 0) return null;
    return { kind, ...(text(raw.title) ? { title: text(raw.title) } : {}), lines, ...(duration ? { duration } : {}) };
  }
  if (kind === 'stats') {
    const stats = Array.isArray(raw.stats)
      ? raw.stats
          .map((stat) => {
            const item = record(stat);
            const label = text(item.label, '', 32);
            const value = text(item.value, '', 32);
            return label && value ? { label, value, ...(tone(item.tone) ? { tone: tone(item.tone) } : {}) } : null;
          })
          .filter((stat): stat is MotionStat => Boolean(stat))
          .slice(0, 4)
      : [];
    if (stats.length === 0) return null;
    return { kind, ...(text(raw.title) ? { title: text(raw.title) } : {}), stats, ...(duration ? { duration } : {}) };
  }
  if (kind === 'cards') {
    const cards = Array.isArray(raw.cards)
      ? raw.cards
          .map((card) => {
            const item = record(card);
            const title = text(item.title, '', 48);
            const body = text(item.body, '', 160);
            return title && body ? { title, body } : null;
          })
          .filter((card): card is MotionCard => Boolean(card))
          .slice(0, 4)
      : [];
    if (cards.length === 0) return null;
    return { kind, ...(text(raw.title) ? { title: text(raw.title) } : {}), cards, ...(duration ? { duration } : {}) };
  }
  if (kind === 'code') {
    const lines = Array.isArray(raw.lines)
      ? raw.lines.map((line) => text(line, '', 120)).filter(Boolean).slice(0, 12)
      : [];
    if (lines.length === 0) return null;
    return {
      kind,
      ...(text(raw.title) ? { title: text(raw.title) } : {}),
      ...(text(raw.language, '', 24) ? { language: text(raw.language, '', 24) } : {}),
      lines,
      ...(duration ? { duration } : {}),
    };
  }
  if (kind === 'score') {
    const value = number(raw.value, 100, 0, 100);
    const notes = Array.isArray(raw.notes)
      ? raw.notes.map((note) => text(note, '', 80)).filter(Boolean).slice(0, 4)
      : [];
    return {
      kind,
      ...(text(raw.title) ? { title: text(raw.title) } : {}),
      value,
      ...(text(raw.grade, '', 4) ? { grade: text(raw.grade, '', 4) } : {}),
      ...(notes.length > 0 ? { notes } : {}),
      ...(duration ? { duration } : {}),
    };
  }
  return null;
}

export function normalizeMotionSpec(input: unknown, defaults: MotionDefaults = {}): NormalizedMotionSpec {
  const raw = record(input);
  const paletteRaw = record(raw.palette);
  const palette: MotionPalette = {
    bg: color(paletteRaw.bg, color(defaults.palette?.bg, MOTION_PALETTE.bg)),
    panel: color(paletteRaw.panel, color(defaults.palette?.panel, MOTION_PALETTE.panel)),
    ink: color(paletteRaw.ink, color(defaults.palette?.ink, MOTION_PALETTE.ink)),
    muted: color(paletteRaw.muted, color(defaults.palette?.muted, MOTION_PALETTE.muted)),
    line: color(paletteRaw.line, color(defaults.palette?.line, MOTION_PALETTE.line)),
    accent: color(paletteRaw.accent, color(defaults.palette?.accent, MOTION_PALETTE.accent)),
    accent2: color(paletteRaw.accent2, color(defaults.palette?.accent2, MOTION_PALETTE.accent2)),
    score: color(paletteRaw.score, color(defaults.palette?.score, MOTION_PALETTE.score)),
  };
  const width = Math.round(number(raw.width, defaults.width ?? 1200, 640, 2400));
  const height = Math.round(number(raw.height, defaults.height ?? 630, 360, 1600));
  const fps = Math.round(number(raw.fps, defaults.fps ?? 12, 1, 30));
  const requestedDuration = number(raw.duration, defaults.duration ?? 8, 2, 40);
  const scenes = Array.isArray(raw.scenes)
    ? raw.scenes.map(normalizeScene).filter((scene): scene is MotionScene => Boolean(scene)).slice(0, 8)
    : [];
  if (scenes.length === 0) throw new Error('A motion demo needs at least one scene.');

  const equal = requestedDuration / scenes.length;
  const rawDurations = scenes.map((scene) => number(scene.duration, equal, 0.4, 20));
  const rawTotal = rawDurations.reduce((sum, value) => sum + value, 0);
  const requested = number(raw.duration, defaults.duration ?? rawTotal, 2, 40);
  const scale = rawTotal > 0 ? requested / rawTotal : 1;
  const durations = rawDurations.map((value) => Math.max(0.4, value * scale));
  const total = durations.reduce((sum, value) => sum + value, 0);
  let cursor = 0;
  const timed: MotionSceneTiming[] = scenes.map((scene, index) => {
    const start = cursor;
    cursor += durations[index];
    return { scene, start, duration: durations[index] };
  });

  return {
    version: 1,
    title: text(raw.title, text(defaults.title, 'Awesome README')),
    tagline: text(raw.tagline, text(defaults.tagline, 'Docs your agent can trust.')),
    ...(text(raw.meta ?? defaults.meta) ? { meta: text(raw.meta ?? defaults.meta) } : {}),
    ...(text(raw.caption ?? defaults.caption) ? { caption: text(raw.caption ?? defaults.caption) } : {}),
    width,
    height,
    fps,
    duration: total,
    palette,
    scenes: timed,
  };
}
