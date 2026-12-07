import type { Asset, ReadmePlan, RepoProfile } from '../core/types.js';
import type { RenderAssets } from '../core/render.js';
import { heroCommand } from '../core/plan.js';
import { getTheme } from '../themes/index.js';
import { renderHero } from './hero.js';
import { renderSocial } from './social.js';
import { badgeDimensions, renderBadge } from './badge.js';
import { readManifest, saveAsset, writeManifest } from './manifest.js';

export interface LocalBuildResult {
  assets: Asset[];
  paths: RenderAssets;
}

export function plannedAssetPaths(plan: ReadmePlan): RenderAssets {
  const badges: Record<string, string> = {};
  for (const badge of plan.badges.filter((item) => item.mode === 'local')) {
    badges[badge.id] = `.awesome-readme/assets/badge-${badge.id}.svg`;
  }
  const needsHero = plan.hero.assetId !== 'demo';
  return {
    heroLight: needsHero ? '.awesome-readme/assets/hero-light.svg' : undefined,
    heroDark: needsHero ? '.awesome-readme/assets/hero-dark.svg' : undefined,
    social: '.awesome-readme/assets/social.svg',
    badges,
  };
}

export function buildLocalAssets(root: string, profile: RepoProfile, plan: ReadmePlan): LocalBuildResult {
  const theme = getTheme(plan.theme);
  const assets: Asset[] = [];
  const needsHero = plan.hero.assetId !== 'demo';

  if (needsHero) {
    const heroOptions = {
      name: plan.hero.headline,
      tagline: plan.hero.tagline,
      version: profile.version,
      repoUrl: profile.repoUrl,
      command: heroCommand(profile),
    };

    const heroLight = renderHero(theme, heroOptions, 'light');
    const heroDark = renderHero(theme, heroOptions, 'dark');
    assets.push(
      saveAsset(root, {
        id: 'hero-light',
        kind: 'hero',
        ext: 'svg',
        content: heroLight,
        alt: `${plan.name} — ${plan.tagline}`,
        width: 1200,
        height: 320,
        provider: 'local-svg',
        license: 'MIT',
      }),
    );
    assets.push(
      saveAsset(root, {
        id: 'hero-dark',
        kind: 'hero',
        ext: 'svg',
        content: heroDark,
        alt: `${plan.name} — ${plan.tagline} (dark)`,
        width: 1200,
        height: 320,
        provider: 'local-svg',
        license: 'MIT',
      }),
    );
  }

  const social = renderSocial(
    theme,
    {
      name: plan.name,
      tagline: plan.tagline,
      version: profile.version,
      license: profile.license,
      language: profile.language,
      repoUrl: profile.repoUrl,
    },
    'light',
  );
  assets.push(
    saveAsset(root, {
      id: 'social',
      kind: 'social',
      ext: 'svg',
      content: social,
      alt: `${plan.name} social preview`,
      width: 1280,
      height: 640,
      provider: 'local-svg',
      license: 'MIT',
    }),
  );

  const badges: Record<string, string> = {};
  for (const badge of plan.badges.filter((item) => item.mode === 'local')) {
    const options = {
      label: badge.label,
      value: badge.value,
      color: badge.color,
      style: theme.badgeStyle,
    };
    const dimensions = badgeDimensions(options);
    const asset = saveAsset(root, {
      id: `badge-${badge.id}`,
      kind: 'badge',
      ext: 'svg',
      content: renderBadge(options),
      alt: badge.alt,
      width: dimensions.width,
      height: dimensions.height,
      provider: 'local-svg',
      license: 'MIT',
    });
    badges[badge.id] = asset.path;
    assets.push(asset);
  }

  const external = readManifest(root).filter((asset) => asset.external);
  writeManifest(root, [...external, ...assets]);

  return {
    assets,
    paths: {
      heroLight: needsHero ? '.awesome-readme/assets/hero-light.svg' : undefined,
      heroDark: needsHero ? '.awesome-readme/assets/hero-dark.svg' : undefined,
      social: '.awesome-readme/assets/social.svg',
      badges,
    },
  };
}
