import path from 'node:path';
import { exists, readJson, sha256, writeJson, writeText } from '../core/fs.js';
import { loadConfig } from '../core/config.js';
import { planReadme } from '../core/plan.js';
import { scanRepo } from '../core/profile.js';
import { buildReadme, readPlan, scoreProject, verifyProject } from '../core/pipeline.js';
import { saveAsset } from '../assets/manifest.js';
import type { PlanSection, ThemeName } from '../core/types.js';
import { autoStoryboard, type StoryboardOptions } from './storyboard.js';
import { captureMotionGif } from './gif.js';
import { renderMotionHtml } from './html.js';
import { renderMotionSvg } from './svg.js';
import {
  normalizeMotionSpec,
  type MotionDemoSpec,
  type MotionPalette,
  type NormalizedMotionSpec,
} from './types.js';

export type MotionFormat = 'svg' | 'gif' | 'html';

export interface MotionOptions {
  spec?: unknown;
  auto?: boolean;
  formats?: MotionFormat[];
  attach?: boolean;
  title?: string;
  theme?: ThemeName | string;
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
  html: string;
  createdAt: string;
}

const DEFAULT_FORMATS: MotionFormat[] = ['svg', 'gif', 'html'];

function motionDir(root: string): string {
  return path.join(root, '.docsmith');
}

function normalizeFormats(formats: MotionFormat[] | undefined, attach: boolean): MotionFormat[] {
  const values = (formats && formats.length > 0 ? formats : DEFAULT_FORMATS).filter(
    (value): value is MotionFormat => value === 'svg' || value === 'gif' || value === 'html',
  );
  const unique = [...new Set(values)];
  if (attach && !unique.includes('svg') && !unique.includes('gif')) unique.push('svg');
  return unique.length > 0 ? unique : DEFAULT_FORMATS;
}

function storyboardOptions(profile: ReturnType<typeof scanRepo>, options: MotionOptions, score: number, verify?: MotionOptions['verify']): StoryboardOptions {
  return {
    title: options.title,
    theme: options.theme,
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
  const input = options.spec ?? autoStoryboard(profile, storyboardOptions(profile, options, score, options.verify));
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
    text: `<p align="center"><img src="${options.path}" alt="${options.alt ?? title}" width="${width}"></p>\n\n<p align="center"><sub>${options.caption ?? 'Generated with docsmith motion.'}</sub></p>`,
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
  const input = options.spec ?? autoStoryboard(profile, storyboardOptions(profile, options, score, verify));
  const spec = normalizeMotionSpec(input, {
    title: options.title,
    width: options.width,
    height: options.height,
    fps: options.fps,
    duration: options.duration,
    palette: options.palette,
  });
  const formats = normalizeFormats(options.formats, Boolean(options.attach));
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
    (!formats.includes('gif') || (Boolean(cache.gif) && exists(path.join(root, cache.gif!))));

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

  writeJson(cachePath, {
    hash,
    ...(svgPath ? { svg: svgPath } : {}),
    ...(gifPath ? { gif: gifPath } : {}),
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
    formats,
    cached: false,
    ...(warning ? { warning } : {}),
    ...(gifFrames ? { gifFrames } : {}),
    ...(readme ? { readme } : {}),
    ...(section ? { section } : {}),
  };
}
