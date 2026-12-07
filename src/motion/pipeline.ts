import path from 'node:path';
import { exists, readJson, sha256, writeJson, writeText } from '../core/fs.js';
import { loadConfig } from '../core/config.js';
import { planReadme } from '../core/plan.js';
import { scanRepo } from '../core/profile.js';
import { buildReadme, readPlan, scoreProject, verifyProject } from '../core/pipeline.js';
import { saveAsset } from '../assets/manifest.js';
import type { PlanSection, ThemeName } from '../core/types.js';
import { autoStoryboard, listMotionTemplates, templateStoryboard, type MotionTemplate, type StoryboardOptions } from './storyboard.js';
import { captureMotionGif, captureMotionPoster } from './gif.js';
import { renderMotionHtml } from './html.js';
import { renderMotionSvg } from './svg.js';
import {
  normalizeMotionSpec,
  type MotionDemoSpec,
  type MotionPalette,
  type NormalizedMotionSpec,
} from './types.js';

export type MotionFormat = 'svg' | 'gif' | 'html' | 'poster';

export interface MotionOptions {
  spec?: unknown;
  auto?: boolean;
  formats?: MotionFormat[];
  attach?: boolean;
  title?: string;
  theme?: ThemeName | string;
  template?: string;
  poster?: boolean;
  posterTime?: number;
  fps?: number;
  duration?: number;
  width?: number;
  height?: number;
  force?: boolean;
  testCount?: number;
  mcpTools?: number;
  score?: number;
  verify?: { pass: number; fail: number; warn: number; skip: number };
  repoUrl?: string | null;
  position?: number;
  chromium?: string | null;
  palette?: Partial<MotionPalette>;
}

export interface MotionResult {
  root: string;
  spec: NormalizedMotionSpec;
  specPath: string;
  htmlPath: string;
  svgPath?: string;
  gifPath?: string;
  posterPath?: string;
  template?: string;
  formats: MotionFormat[];
  cached: boolean;
  warning?: string;
  gifFrames?: number;
  readme?: string;
  section?: { id: string; title: string };
}

interface MotionCache {
  hash: string;
  svg?: string;
  gif?: string;
  poster?: string;
  html: string;
  createdAt: string;
}

const DEFAULT_FORMATS: MotionFormat[] = ['svg', 'gif', 'html'];

function motionDir(root: string): string {
  return path.join(root, '.awesome-readme');
}

function normalizeFormats(formats: MotionFormat[] | undefined, attach: boolean): MotionFormat[] {
  const values = (formats && formats.length > 0 ? formats : DEFAULT_FORMATS).filter(
    (value): value is MotionFormat => value === 'svg' || value === 'gif' || value === 'html' || value === 'poster',
  );
  const unique = [...new Set(values)];
  if (attach && !unique.includes('svg') && !unique.includes('gif')) unique.push('svg');
  return unique.length > 0 ? unique : DEFAULT_FORMATS;
}

function storyboardOptions(profile: ReturnType<typeof scanRepo>, options: MotionOptions, score: number, verify?: MotionOptions['verify']): StoryboardOptions {
  return {
    title: options.title,
    theme: options.theme,
    template: options.template,
    score,
    ...(verify ? { verify } : {}),
    testCount: options.testCount,
    mcpTools: options.mcpTools,
    duration: options.duration,
    fps: options.fps,
    width: options.width,
    height: options.height,
    repoUrl: options.repoUrl ?? profile.repoUrl,
    palette: options.palette,
  };
}

export function planMotionDemo(rootInput: string, options: MotionOptions = {}): NormalizedMotionSpec {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const score = options.score ?? scoreProject(root).score;
  const input = options.spec ?? templateStoryboard(options.template, profile, storyboardOptions(profile, options, score, options.verify));
  return normalizeMotionSpec(input, {
    title: options.title,
    width: options.width,
    height: options.height,
    fps: options.fps,
    duration: options.duration,
    palette: options.palette,
  });
}

export function attachMotionDemo(
  rootInput: string,
  options: {
    path: string;
    title?: string;
    alt?: string;
    caption?: string;
    width?: number;
    position?: number;
  },
): { readme: string; section: { id: string; title: string } } {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const plan = readPlan(root) ?? planReadme(profile);
  const title = options.title ?? 'Motion demo';
  const width = Math.max(480, Math.min(1000, options.width ?? 1000));
  const section: PlanSection = {
    id: 'motion-demo',
    kind: 'prose',
    title,
    text: `<p align="center"><img src="${options.path}" alt="${options.alt ?? title}" width="${width}"></p>\n\n<p align="center"><sub>${options.caption ?? 'Generated with awesome-readme motion.'}</sub></p>`,
  };
  const index = plan.sections.findIndex((item) => item.id === 'motion-demo');
  if (index >= 0) {
    plan.sections[index] = section;
  } else {
    const position = Math.max(0, Math.min(plan.sections.length, options.position ?? 0));
    plan.sections.splice(position, 0, section);
  }
  writeJson(path.join(motionDir(root), 'readme.json'), plan);
  const built = buildReadme(root, { existingPlan: plan, write: true });
  return { readme: built.readmePath, section: { id: section.id, title: section.title } };
}

export async function makeMotionDemo(rootInput: string, options: MotionOptions = {}): Promise<MotionResult> {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const config = loadConfig(root);
  const score = options.score ?? scoreProject(root).score;
  const verify = options.verify ?? (await verifyProject(root, { config })).summary;
  const input = options.spec ?? templateStoryboard(options.template, profile, storyboardOptions(profile, options, score, verify));
  const spec = normalizeMotionSpec(input, {
    title: options.title,
    width: options.width,
    height: options.height,
    fps: options.fps,
    duration: options.duration,
    palette: options.palette,
  });
  const requestedFormats = options.poster ? [...(options.formats ?? DEFAULT_FORMATS), 'poster' as MotionFormat] : options.formats;
  const formats = normalizeFormats(requestedFormats, Boolean(options.attach));
  const specPath = path.join(motionDir(root), 'motion.json');
  const htmlPath = path.join(motionDir(root), 'motion.html');
  const cachePath = path.join(motionDir(root), 'motion.cache.json');
  const hash = sha256(JSON.stringify(spec));
  const cache = readJson<MotionCache>(cachePath);
  const cached =
    !options.force &&
    cache?.hash === hash &&
    exists(specPath) &&
    exists(htmlPath) &&
    (!formats.includes('svg') || (Boolean(cache.svg) && exists(path.join(root, cache.svg!)))) &&
    (!formats.includes('gif') || (Boolean(cache.gif) && exists(path.join(root, cache.gif!)))) &&
    (!formats.includes('poster') || (Boolean(cache.poster) && exists(path.join(root, cache.poster!))));

  if (cached && cache) {
    let readme: string | undefined;
    let section: { id: string; title: string } | undefined;
    if (options.attach) {
      const attached = attachMotionDemo(root, {
        path: cache.gif ?? cache.svg ?? '',
        title: 'Motion demo',
        alt: `${spec.title} motion demo`,
        caption: spec.caption,
        width: spec.width,
        position: options.position,
      });
      readme = attached.readme;
      section = attached.section;
    }
    return {
      root,
      spec,
      specPath,
      htmlPath,
      ...(cache.svg ? { svgPath: cache.svg } : {}),
      ...(cache.gif ? { gifPath: cache.gif } : {}),
      ...(cache.poster ? { posterPath: cache.poster } : {}),
      template: options.template ?? 'auto',
      formats,
      cached: true,
      readme,
      section,
    };
  }

  writeJson(specPath, spec);
  const svg = renderMotionSvg(spec);
  const html = renderMotionHtml(spec);
  writeText(htmlPath, html);

  let svgPath: string | undefined;
  let gifPath: string | undefined;
  let posterPath: string | undefined;
  let warning: string | undefined;
  let gifFrames: number | undefined;

  if (formats.includes('svg')) {
    const asset = saveAsset(root, {
      id: 'motion-demo',
      kind: 'motion',
      ext: 'svg',
      content: svg,
      alt: `${spec.title} motion demo`,
      width: spec.width,
      height: spec.height,
      provider: 'local-motion',
      license: 'MIT',
    });
    svgPath = asset.path;
  }

  if (formats.includes('gif')) {
    const gif = await captureMotionGif(htmlPath, spec, {
      fps: spec.fps,
      width: spec.width,
      height: spec.height,
      duration: spec.duration,
      chromium: options.chromium,
    });
    if (gif) {
      const asset = saveAsset(root, {
        id: 'motion-demo',
        kind: 'motion',
        ext: 'gif',
        content: gif.buffer,
        alt: `${spec.title} motion demo`,
        width: spec.width,
        height: spec.height,
        provider: 'local-motion',
        license: 'MIT',
      });
      gifPath = asset.path;
      gifFrames = gif.frames;
    } else {
      warning = 'Chromium was not found. Generated the animated SVG and HTML player only.';
    }
  }

  if (formats.includes('poster')) {
    const poster = await captureMotionPoster(htmlPath, spec, {
      time: options.posterTime,
      width: spec.width,
      height: spec.height,
      chromium: options.chromium,
    });
    if (poster) {
      const asset = saveAsset(root, {
        id: 'motion-poster',
        kind: 'motion',
        ext: 'png',
        content: poster,
        alt: `${spec.title} motion poster`,
        width: spec.width,
        height: spec.height,
        provider: 'local-motion',
        license: 'MIT',
      });
      posterPath = asset.path;
    } else if (!warning) {
      warning = 'Chromium was not found. Generated the animated SVG and HTML player only.';
    }
  }

  writeJson(cachePath, {
    hash,
    ...(svgPath ? { svg: svgPath } : {}),
    ...(gifPath ? { gif: gifPath } : {}),
    ...(posterPath ? { poster: posterPath } : {}),
    html: htmlPath,
    createdAt: new Date().toISOString(),
  } satisfies MotionCache);

  let readme: string | undefined;
  let section: { id: string; title: string } | undefined;
  if (options.attach) {
    const target = gifPath ?? svgPath;
    if (!target) throw new Error('Nothing to attach. Request the svg or gif format.');
    const attached = attachMotionDemo(root, {
      path: target,
      title: 'Motion demo',
      alt: `${spec.title} motion demo`,
      caption: spec.caption,
      width: spec.width,
      position: options.position,
    });
    readme = attached.readme;
    section = attached.section;
  }

  return {
    root,
    spec,
    specPath,
    htmlPath,
    ...(svgPath ? { svgPath } : {}),
    ...(gifPath ? { gifPath } : {}),
    ...(posterPath ? { posterPath } : {}),
    template: options.template ?? 'auto',
    formats,
    cached: false,
    ...(warning ? { warning } : {}),
    ...(gifFrames ? { gifFrames } : {}),
    ...(readme ? { readme } : {}),
    ...(section ? { section } : {}),
  };
}


export function detachMotionDemo(rootInput: string): { removed: boolean; readme?: string } {
  const root = path.resolve(rootInput);
  const plan = readPlan(root);
  if (!plan) return { removed: false };
  const sections = plan.sections.filter((section) => section.id !== 'motion-demo');
  if (sections.length === plan.sections.length) return { removed: false };
  plan.sections = sections;
  writeJson(path.join(motionDir(root), 'readme.json'), plan);
  const built = buildReadme(root, { existingPlan: plan, write: true });
  return { removed: true, readme: built.readmePath };
}

export function validateMotionDemo(input: unknown): { ok: boolean; errors: string[]; spec?: NormalizedMotionSpec } {
  try {
    return { ok: true, errors: [], spec: normalizeMotionSpec(input) };
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : String(error)] };
  }
}

export { listMotionTemplates, type MotionTemplate };
