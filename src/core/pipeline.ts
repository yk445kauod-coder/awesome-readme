import path from 'node:path';
import { exists, readJson, readText, writeJson, writeText } from './fs.js';
import { runGit } from './git.js';
import { loadConfig, saveConfig } from './config.js';
import { planReadme, type PlanOptions } from './plan.js';
import { renderReadme, type RenderAssets } from './render.js';
import { scoreReadme, type ScoreResult } from './score.js';
import { verifyDocs, type VerifyOptions } from './verify.js';
import { writePreview } from './preview.js';
import { scanRepo } from './profile.js';
import { getTheme } from '../themes/index.js';
import { buildLocalAssets, plannedAssetPaths } from '../assets/build.js';
import type { AwesomeReadmeConfig, ReadmePlan, RepoProfile, VerifyResult } from './types.js';

export interface BuildOptions extends PlanOptions {
  config?: AwesomeReadmeConfig;
  existingPlan?: ReadmePlan | null;
  write?: boolean;
}

export interface BuildResult {
  root: string;
  profile: RepoProfile;
  plan: ReadmePlan;
  markdown: string;
  readmePath: string;
  config: AwesomeReadmeConfig;
  assets: RenderAssets;
}

export function readPlan(root: string): ReadmePlan | null {
  return readJson<ReadmePlan>(path.join(root, '.awesome-readme', 'readme.json'));
}

export function buildReadme(rootInput: string, options: BuildOptions = {}): BuildResult {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const config = options.config ?? loadConfig(root);
  const existing = options.existingPlan !== undefined ? options.existingPlan : readPlan(root);
  const plan =
    existing ??
    planReadme(profile, {
      theme: options.theme ?? config.theme,
      audience: options.audience ?? config.audience,
      tagline: options.tagline,
    });

  if (options.theme && options.theme !== 'auto') plan.theme = options.theme;
  if (options.audience) plan.audience = options.audience;
  if (options.tagline) {
    plan.tagline = options.tagline;
    plan.hero.tagline = options.tagline;
    plan.assets = plan.assets.map((asset) => (asset.id === 'hero' ? { ...asset, alt: `${plan.name} — ${options.tagline}` } : asset));
  }

  let scoreBadge = plan.badges.find((badge) => badge.id === 'score');
  if (!scoreBadge) {
    scoreBadge = {
      id: 'score',
      label: 'README',
      value: '--/100',
      color: '#16a34a',
      mode: 'local',
      alt: 'README score',
    };
    plan.badges.push(scoreBadge);
  }

  const local = options.write === false ? null : buildLocalAssets(root, profile, plan);
  let assets: RenderAssets = local ? { ...local.paths } : plannedAssetPaths(plan);
  const demo = plan.sections.find((section) => section.kind === 'asset')?.asset;
  if (demo) assets.demo = demo;

  let markdown = renderReadme(plan, getTheme(plan.theme), assets, {
    repoUrl: profile.repoUrl,
    footer: config.generatorFooter,
  });

  const scored = scoreReadme(markdown, profile);
  const value = `${scored.score}/100`;
  const changed = scoreBadge.value !== value;
  scoreBadge.value = value;
  scoreBadge.alt = `README score ${value}`;
  if (changed) {
    scoreBadge.color = scored.score >= 90 ? '#16a34a' : scored.score >= 70 ? '#f59e0b' : '#dc2626';
    if (options.write !== false) {
      const rebuilt = buildLocalAssets(root, profile, plan);
      assets = { ...rebuilt.paths };
    } else {
      assets = plannedAssetPaths(plan);
    }
    if (demo) assets.demo = demo;
    markdown = renderReadme(plan, getTheme(plan.theme), assets, {
      repoUrl: profile.repoUrl,
      footer: config.generatorFooter,
    });
  }

  const readmePath = path.join(root, 'README.md');
  if (options.write !== false) {
    writeText(readmePath, markdown);
    writeJson(path.join(root, '.awesome-readme', 'readme.json'), plan);
    if (!exists(path.join(root, '.awesome-readme', 'config.json'))) {
      const defaults = loadConfig(root);
      saveConfig(root, { ...defaults, theme: plan.theme, audience: plan.audience });
    }
  }

  return { root, profile, plan, markdown, readmePath, config, assets };
}

export function initProject(rootInput: string, options: BuildOptions = {}): BuildResult {
  const result = buildReadme(rootInput, { ...options, write: true });
  writePreview(result.root, result.markdown, result.plan.name);
  return result;
}

export function previewProject(rootInput: string): { file: string; title: string } {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const markdown = readText(path.join(root, 'README.md')) ?? '';
  const file = writePreview(root, markdown, profile.displayName);
  return { file, title: profile.displayName };
}

export async function verifyProject(
  rootInput: string,
  options: VerifyOptions = {},
): Promise<VerifyResult> {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const config = options.config ?? loadConfig(root);
  return verifyDocs(root, profile, {
    network: options.network ?? config.verify.checkLinks,
    config,
  });
}

export function scoreProject(rootInput: string): ScoreResult {
  const root = path.resolve(rootInput);
  const profile = scanRepo(root);
  const text = readText(path.join(root, 'README.md')) ?? '';
  return scoreReadme(text, profile);
}

export function staleDocs(rootInput: string, since = 'HEAD~1'): { since: string; files: string[]; docs: string[] } {
  const root = path.resolve(rootInput);
  const changed = runGit(root, ['diff', '--name-only', since]) ?? '';
  const files = changed.split('\n').map((file) => file.trim()).filter(Boolean);
  const docs = files.filter((file) => /\.(md|mdx)$/i.test(file) || /^docs\//.test(file));
  return { since, files, docs };
}
