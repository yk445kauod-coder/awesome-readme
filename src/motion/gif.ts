import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { PNG } from 'pngjs';
import type { NormalizedMotionSpec } from './types.js';

const require = createRequire(import.meta.url);
const gifenc = require('gifenc') as {
  GIFEncoder: typeof import('gifenc').GIFEncoder;
  quantize: typeof import('gifenc').quantize;
  applyPalette: typeof import('gifenc').applyPalette;
};
const { GIFEncoder, applyPalette, quantize } = gifenc;

const run = promisify(execFile);

export interface MotionGifOptions {
  fps?: number;
  width?: number;
  height?: number;
  duration?: number;
  chromium?: string | null;
}

export interface MotionGifResult {
  buffer: Buffer;
  frames: number;
  fps: number;
}

export function findChromium(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter((value): value is string => Boolean(value));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const found = execFileSync('which', [name], { encoding: 'utf8' }).trim();
      if (found) return found;
    } catch {
      // keep looking
    }
  }
  return null;
}

export async function captureMotionPoster(
  htmlPath: string,
  spec: NormalizedMotionSpec,
  options: { time?: number; width?: number; height?: number; chromium?: string | null } = {},
): Promise<Buffer | null> {
  const chromium = options.chromium ?? findChromium();
  if (!chromium) return null;
  const width = Math.round(options.width ?? spec.width);
  const height = Math.round(options.height ?? spec.height);
  const last = spec.scenes[spec.scenes.length - 1];
  const time = Math.max(0, options.time ?? (last ? last.start + last.duration * 0.62 : spec.duration * 0.62));
  const dir = await mkdtemp(path.join(tmpdir(), 'awesome-readme-poster-'));
  const file = path.join(dir, 'poster.png');
  try {
    await run(
      chromium,
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${width},${height}`,
        `--screenshot=${file}`,
        `file://${htmlPath}?t=${time.toFixed(3)}`,
      ],
      { timeout: 30_000 },
    );
    return await readFile(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function captureMotionGif(
  htmlPath: string,
  spec: NormalizedMotionSpec,
  options: MotionGifOptions = {},
): Promise<MotionGifResult | null> {
  const chromium = options.chromium ?? findChromium();
  if (!chromium) return null;

  const width = Math.round(options.width ?? spec.width);
  const height = Math.round(options.height ?? spec.height);
  const duration = Math.max(0.5, options.duration ?? spec.duration);
  const fps = Math.max(1, Math.min(30, Math.round(options.fps ?? spec.fps)));
  const frames = Math.max(2, Math.round(duration * fps));
  const dir = await mkdtemp(path.join(tmpdir(), 'awesome-readme-motion-'));
  const gif = GIFEncoder();
  let palette: number[][] | null = null;

  try {
    for (let index = 0; index < frames; index += 1) {
      const time = (index / frames) * duration;
      const file = path.join(dir, `frame-${String(index).padStart(3, '0')}.png`);
      await run(
        chromium,
        [
          '--headless',
          '--no-sandbox',
          '--disable-gpu',
          '--hide-scrollbars',
          '--force-device-scale-factor=1',
          `--window-size=${width},${height}`,
          `--screenshot=${file}`,
          `file://${htmlPath}?t=${time.toFixed(3)}`,
        ],
        { timeout: 30_000 },
      );
      const png = PNG.sync.read(await readFile(file));
      const rgba = new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength);
      const framePalette = quantize(rgba, 256);
      const indexed = applyPalette(rgba, framePalette);
      if (!palette) palette = framePalette;
      gif.writeFrame(indexed, width, height, {
        palette: index === 0 ? framePalette : palette,
        delay: Math.round(1000 / fps),
        ...(index === 0 ? { repeat: 0 } : {}),
      });
    }
    gif.finish();
    return { buffer: Buffer.from(gif.bytes()), frames, fps };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
