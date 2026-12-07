import path from 'node:path';
import { ensureDir, readJson, sha256, writeJson } from '../core/fs.js';
import type {
  Asset,
  AssetRequest,
  ConsentCard,
  AwesomeReadmeConfig,
  GenerateAssetResult,
  ProviderInfo,
  ProviderStatus,
  ThemeName,
} from '../core/types.js';
import { getTheme } from '../themes/index.js';
import { renderAbstract, renderBarChart, renderCodeCard } from './local.js';
import { renderHero } from './hero.js';
import { renderSocial } from './social.js';
import { badgeDimensions, renderBadge } from './badge.js';
import { saveAsset, saveUrlAsset } from './manifest.js';
import { runExternalProvider, type AdapterResult } from './external.js';

export const PROVIDERS: ProviderInfo[] = [
  {
    id: 'local-svg',
    label: 'Local SVG',
    kinds: ['hero', 'social', 'badge', 'illustration'],
    privacy: 'local',
    license: 'MIT',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
  },
  {
    id: 'local-code',
    label: 'Local code card',
    kinds: ['code'],
    privacy: 'local',
    license: 'MIT',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
  },
  {
    id: 'local-chart',
    label: 'Local chart',
    kinds: ['chart'],
    privacy: 'local',
    license: 'MIT',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
  },
  {
    id: 'openai-image',
    label: 'OpenAI Images',
    kinds: ['hero', 'illustration'],
    requiresKey: 'OPENAI_API_KEY',
    privacy: 'sends-prompt',
    license: 'Provider terms',
    pricing: 'paid',
    estimatedUsd: 0.04,
    implemented: true,
    docs: 'https://platform.openai.com/docs/guides/image-generation',
  },
  {
    id: 'screenshotone',
    label: 'ScreenshotOne',
    kinds: ['screenshot'],
    requiresKey: 'SCREENSHOTONE_ACCESS_KEY',
    privacy: 'sends-url',
    license: 'Provider terms',
    pricing: 'paid',
    estimatedUsd: 0.01,
    implemented: true,
    docs: 'https://screenshotone.com',
  },
  {
    id: 'kroki',
    label: 'Kroki',
    kinds: ['diagram'],
    privacy: 'sends-snippet',
    license: 'MIT client; renderer terms',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
    docs: 'https://kroki.io',
  },
  {
    id: 'iconify',
    label: 'Iconify',
    kinds: ['icon'],
    privacy: 'sends-text',
    license: 'Per icon set',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
    docs: 'https://iconify.design',
  },
  {
    id: 'quickchart',
    label: 'QuickChart',
    kinds: ['chart'],
    privacy: 'sends-snippet',
    license: 'Renderer terms',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
    docs: 'https://quickchart.io',
  },
  {
    id: 'shields',
    label: 'Shields.io',
    kinds: ['badge'],
    privacy: 'sends-text',
    license: 'CC0',
    pricing: 'free',
    estimatedUsd: 0,
    implemented: true,
    docs: 'https://shields.io',
  },
  {
    id: 'replicate-image',
    label: 'Replicate',
    kinds: ['hero', 'illustration'],
    requiresKey: 'REPLICATE_API_TOKEN',
    privacy: 'sends-prompt',
    license: 'Provider terms',
    pricing: 'paid',
    estimatedUsd: 0.01,
    implemented: false,
    docs: 'https://replicate.com',
  },
  {
    id: 'fal-image',
    label: 'fal',
    kinds: ['hero', 'illustration'],
    requiresKey: 'FAL_KEY',
    privacy: 'sends-prompt',
    license: 'Provider terms',
    pricing: 'paid',
    estimatedUsd: 0.01,
    implemented: false,
    docs: 'https://fal.ai',
  },
  {
    id: 'stability-image',
    label: 'Stability AI',
    kinds: ['hero', 'illustration'],
    requiresKey: 'STABILITY_API_KEY',
    privacy: 'sends-prompt',
    license: 'Provider terms',
    pricing: 'paid',
    estimatedUsd: 0.03,
    implemented: false,
    docs: 'https://platform.stability.ai',
  },
];

export function listProviders(config?: AwesomeReadmeConfig): ProviderStatus[] {
  return PROVIDERS.map((provider) => ({
    ...provider,
    configured: provider.requiresKey ? Boolean(process.env[provider.requiresKey]) : true,
  })).map((provider) => ({
    ...provider,
    configured: provider.configured && config?.providers?.[provider.id]?.enabled !== false,
  }));
}

function defaultProvider(kind: AssetRequest['kind']): string {
  switch (kind) {
    case 'code':
      return 'local-code';
    case 'chart':
      return 'local-chart';
    case 'diagram':
      return 'kroki';
    case 'screenshot':
      return 'screenshotone';
    case 'icon':
      return 'iconify';
    case 'hero':
    case 'social':
    case 'badge':
    case 'illustration':
    default:
      return 'local-svg';
  }
}

function privacyText(provider: ProviderInfo): string {
  switch (provider.privacy) {
    case 'local':
      return 'Nothing leaves this machine.';
    case 'sends-prompt':
      return 'The prompt text.';
    case 'sends-url':
      return 'The target URL.';
    case 'sends-snippet':
      return 'The diagram or chart source.';
    case 'sends-text':
      return 'Icon names or badge text.';
  }
}

function networkEnabled(config: AwesomeReadmeConfig): boolean {
  return config.allowNetwork || process.env.AWESOME_README_ALLOW_NETWORK === '1';
}

function cachePath(root: string, key: string): string {
  return path.join(root, '.awesome-readme', 'cache', 'assets', `${key}.json`);
}

interface CacheEntry {
  contentB64?: string;
  ext: string;
  width: number;
  height: number;
  license: string;
  costUsd: number;
  url?: string;
}

function readCache(root: string, key: string): AdapterResult | null {
  const entry = readJson<CacheEntry>(cachePath(root, key));
  if (!entry) return null;
  return {
    content: entry.contentB64 ? Buffer.from(entry.contentB64, 'base64') : '',
    ext: entry.ext,
    width: entry.width,
    height: entry.height,
    license: entry.license,
    costUsd: entry.costUsd,
    url: entry.url,
  };
}

function writeCache(root: string, key: string, result: AdapterResult): void {
  const file = cachePath(root, key);
  ensureDir(path.dirname(file));
  const entry: CacheEntry = {
    contentB64: result.content ? Buffer.from(result.content).toString('base64') : undefined,
    ext: result.ext,
    width: result.width,
    height: result.height,
    license: result.license,
    costUsd: result.costUsd,
    url: result.url,
  };
  writeJson(file, entry);
}

function cacheKey(req: AssetRequest, provider: string): string {
  return sha256(
    JSON.stringify({
      provider,
      kind: req.kind,
      prompt: req.prompt ?? '',
      url: req.url ?? '',
      source: req.source ?? '',
      width: req.width ?? 0,
      height: req.height ?? 0,
      meta: req.meta ?? {},
    }),
  );
}

function localGenerate(root: string, req: AssetRequest, provider: string): Asset {
  const theme = getTheme((req.style as ThemeName | undefined) ?? 'minimal');
  const meta = req.meta ?? {};
  const baseId = req.id ?? `${req.kind}-${sha256(JSON.stringify(req)).slice(0, 8)}`;

  if (provider === 'local-svg') {
    if (req.kind === 'hero') {
      const svg = renderHero(
        theme,
        {
          name: meta.name ?? 'Project',
          tagline: meta.tagline ?? req.prompt ?? '',
          version: meta.version ?? null,
          repoUrl: meta.repoUrl ?? null,
          command: meta.command ?? null,
        },
        'light',
      );
      return saveAsset(root, {
        id: baseId,
        kind: 'hero',
        ext: 'svg',
        content: svg,
        alt: meta.alt ?? meta.name ?? 'Project hero',
        width: 1200,
        height: 320,
        provider,
        license: 'MIT',
      });
    }
    if (req.kind === 'social') {
      const svg = renderSocial(
        theme,
        {
          name: meta.name ?? 'Project',
          tagline: meta.tagline ?? req.prompt ?? '',
          version: meta.version ?? null,
          license: meta.license ?? null,
          language: meta.language ?? null,
          repoUrl: meta.repoUrl ?? null,
        },
        'light',
      );
      return saveAsset(root, {
        id: baseId,
        kind: 'social',
        ext: 'svg',
        content: svg,
        alt: meta.alt ?? 'Social preview',
        width: 1280,
        height: 640,
        provider,
        license: 'MIT',
      });
    }
    if (req.kind === 'badge') {
      const options = {
        label: meta.label ?? 'badge',
        value: meta.value ?? '',
        color: meta.color ?? '#2563eb',
        style: (meta.style as 'flat' | 'flat-square' | 'for-the-badge' | 'plastic' | undefined) ?? 'flat',
      };
      const dims = badgeDimensions(options);
      return saveAsset(root, {
        id: baseId,
        kind: 'badge',
        ext: 'svg',
        content: renderBadge(options),
        alt: meta.alt ?? `${options.label}: ${options.value}`,
        width: dims.width,
        height: dims.height,
        provider,
        license: 'MIT',
      });
    }
    const svg = renderAbstract(theme, req.prompt ?? meta.name ?? 'illustration', req.width ?? 1200, req.height ?? 630);
    return saveAsset(root, {
      id: baseId,
      kind: 'illustration',
      ext: 'svg',
      content: svg,
      alt: meta.alt ?? 'Abstract illustration',
      width: req.width ?? 1200,
      height: req.height ?? 630,
      provider,
      license: 'MIT',
    });
  }

  if (provider === 'local-code') {
    const code = req.source ?? '';
    const lines = code.split('\n').length;
    const svg = renderCodeCard({ code, lang: meta.lang, title: meta.title, theme });
    return saveAsset(root, {
      id: baseId,
      kind: 'code',
      ext: 'svg',
      content: svg,
      alt: meta.alt ?? meta.title ?? 'Code example',
      width: 1000,
      height: 78 + Math.max(1, Math.min(24, lines)) * 26 + 24,
      provider,
      license: 'MIT',
    });
  }

  if (provider === 'local-chart') {
    const values = (meta.values ?? '1,2,3')
      .split(',')
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value));
    const labels = meta.labels ? meta.labels.split(',').map((value) => value.trim()) : undefined;
    const svg = renderBarChart({ values, labels, title: meta.title, theme });
    return saveAsset(root, {
      id: baseId,
      kind: 'chart',
      ext: 'svg',
      content: svg,
      alt: meta.alt ?? meta.title ?? 'Bar chart',
      width: 900,
      height: 420,
      provider,
      license: 'MIT',
    });
  }

  throw new Error(`Local provider "${provider}" cannot generate "${req.kind}".`);
}

export async function generateAsset(
  root: string,
  req: AssetRequest,
  config: AwesomeReadmeConfig,
): Promise<GenerateAssetResult> {
  const providerId = req.provider ?? defaultProvider(req.kind);
  const provider = PROVIDERS.find((item) => item.id === providerId);
  if (!provider) return { error: `Unknown provider "${providerId}".` };
  if (!provider.kinds.includes(req.kind)) {
    return { error: `Provider "${providerId}" does not support "${req.kind}".` };
  }
  if (config.providers?.[provider.id]?.enabled === false) {
    return { error: `Provider "${provider.id}" is disabled in .awesome-readme/config.json.` };
  }

  if (provider.privacy === 'local') {
    try {
      return { asset: localGenerate(root, req, provider.id) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  const consent: ConsentCard = {
    provider: provider.id,
    kind: req.kind,
    sends: privacyText(provider),
    destination: provider.label,
    estimatedUsd: provider.estimatedUsd,
    license: provider.license,
    note: 'Only the listed data leaves this machine. No repository files are sent unless they are part of the request.',
  };

  if (!networkEnabled(config)) {
    return {
      requiresNetwork: true,
      consent,
      error: 'Network is disabled. Re-run with --allow-network or set AWESOME_README_ALLOW_NETWORK=1.',
    };
  }

  if (!req.confirm) return { requiresConsent: true, consent };

  if (provider.estimatedUsd > config.maxCostUsd) {
    return {
      requiresConsent: true,
      consent,
      error: `Estimated cost $${provider.estimatedUsd.toFixed(2)} exceeds --max-cost $${config.maxCostUsd.toFixed(2)}.`,
    };
  }

  if (provider.requiresKey && !process.env[provider.requiresKey]) {
    return { consent, error: `Set ${provider.requiresKey} to use ${provider.label}.` };
  }

  if (!provider.implemented) {
    return { consent, error: `Provider "${provider.id}" is declared but not implemented in v1.` };
  }

  const key = cacheKey(req, provider.id);
  const cached = readCache(root, key);
  if (cached) {
    if (cached.url) {
      return {
        asset: saveUrlAsset(root, {
          id: req.id ?? `${req.kind}-${key.slice(0, 8)}`,
          kind: req.kind,
          url: cached.url,
          alt: req.meta?.alt ?? `${provider.label} asset`,
          width: cached.width,
          height: cached.height,
          provider: provider.id,
          license: cached.license,
          costUsd: cached.costUsd,
        }),
      };
    }
    return {
      asset: saveAsset(root, {
        id: req.id ?? `${req.kind}-${key.slice(0, 8)}`,
        kind: req.kind,
        ext: cached.ext,
        content: cached.content,
        alt: req.meta?.alt ?? `${provider.label} asset`,
        width: cached.width,
        height: cached.height,
        provider: provider.id,
        license: cached.license,
        costUsd: cached.costUsd,
        external: true,
      }),
    };
  }

  try {
    const result = await runExternalProvider(provider.id, req, process.env[provider.requiresKey ?? ''] ?? '');
    writeCache(root, key, result);
    if (result.url) {
      return {
        asset: saveUrlAsset(root, {
          id: req.id ?? `${req.kind}-${key.slice(0, 8)}`,
          kind: req.kind,
          url: result.url,
          alt: req.meta?.alt ?? `${provider.label} asset`,
          width: result.width,
          height: result.height,
          provider: provider.id,
          license: result.license,
          costUsd: result.costUsd,
        }),
      };
    }
    return {
      asset: saveAsset(root, {
        id: req.id ?? `${req.kind}-${key.slice(0, 8)}`,
        kind: req.kind,
        ext: result.ext,
        content: result.content,
        alt: req.meta?.alt ?? `${provider.label} asset`,
        width: result.width,
        height: result.height,
        provider: provider.id,
        license: result.license,
        costUsd: result.costUsd,
        external: true,
      }),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      const fallback = localGenerate(root, req, defaultProvider(req.kind));
      return { asset: fallback, fallbackFrom: provider.id, error: message };
    } catch {
      return { consent, error: message };
    }
  }
}
