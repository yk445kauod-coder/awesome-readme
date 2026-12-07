import path from 'node:path';
import { readJson, writeJson } from './fs.js';
import type { AwesomeReadmeConfig, ThemeName } from './types.js';

export const DEFAULT_CONFIG: AwesomeReadmeConfig = {
  theme: 'auto',
  audience: 'developers',
  allowNetwork: false,
  maxCostUsd: 0,
  verify: { ignore: [], checkLinks: false },
  providers: {},
  generatorFooter: true,
};

const THEMES = new Set<ThemeName>(['minimal', 'bold', 'terminal', 'editorial', 'playful']);

export function configPath(root: string): string {
  return path.join(root, '.awesome-readme', 'config.json');
}

export function loadConfig(root: string): AwesomeReadmeConfig {
  const raw = readJson<Partial<AwesomeReadmeConfig>>(configPath(root)) ?? {};
  const merged: AwesomeReadmeConfig = {
    ...DEFAULT_CONFIG,
    ...raw,
    verify: { ...DEFAULT_CONFIG.verify, ...(raw.verify ?? {}) },
    providers: { ...DEFAULT_CONFIG.providers, ...(raw.providers ?? {}) },
  };

  if (merged.theme !== 'auto' && !THEMES.has(merged.theme)) merged.theme = 'auto';
  merged.maxCostUsd = Number.isFinite(merged.maxCostUsd) ? Math.max(0, merged.maxCostUsd) : 0;
  merged.allowNetwork = Boolean(merged.allowNetwork);
  merged.generatorFooter = raw.generatorFooter !== false;
  return merged;
}

export function saveConfig(root: string, config: AwesomeReadmeConfig): void {
  writeJson(configPath(root), config);
}
