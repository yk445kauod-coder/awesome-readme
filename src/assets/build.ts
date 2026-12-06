import type { Asset, ReadmePlan, RepoProfile } from '../core/types.js';
import type { RenderAssets } from '../core/render.js';
import { primaryKind } from '../core/profile.js';
import { getTheme } from '../themes/index.js';
import { renderHero } from './hero.js';
import { renderSocial } from './social.js';
import { badgeDimensions, renderBadge } from './badge.js';
import { saveAsset } from './manifest.js';

export interface LocalBuildResult {
  assets: Asset[];
  paths: RenderAssets;
}

function heroCommand(profile: RepoProfile): string {
  const kind = primaryKind(profile);
  if (kind === 'cli' && profile.bins.length > 0) return `npx ${profile.name} --help`;
  if (kind === 'library' && profile.name) return `npm install ${profile.name}`;
  if (kind === 'app') return `${profile.packageManager} run dev`;
  return 'whoami';
}

export function plannedAssetPaths(plan: ReadmePlan): RenderAssets {
  const badges: Record<string, string> = {};
  for (const badge of plan.badges.filter((item) => item.mode === 'local')) {
    badges[badge.id] = `.docsmith/assets/badge-${badge.id}.svg`;
  }
  return {
    heroLight: '.docsmith/assets/hero-light.svg',
    heroDark: '.docsmith/assets/hero-dark.svg',
    social: '.docsmith/assets/social.svg',
    badges,
  };
}

export function buildLocalAssets(root: string, profile: RepoProfile, plan: ReadmePlan): LocalBuildResult {
  const theme = getTheme(plan.theme);
  const assets: Asset[] = [];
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

  return {
    assets,
    paths: {
      heroLight: '.docsmith/assets/hero-light.svg',
      heroDark: '.docsmith/assets/hero-dark.svg',
      social: '.docsmith/assets/social.svg',
      badges,
    },
  };
}
