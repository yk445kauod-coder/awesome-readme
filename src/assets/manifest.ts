import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ensureDir, readJson, writeJson } from '../core/fs.js';
import type { Asset, AssetKind } from '../core/types.js';

export interface SaveAssetInput {
  id: string;
  kind: AssetKind;
  ext: string;
  content: string | Buffer;
  alt: string;
  width: number;
  height: number;
  provider: string;
  license: string;
  costUsd?: number;
  external?: boolean;
  attribution?: string;
  url?: string;
  hash?: string;
}

export function assetsDir(root: string): string {
  return path.join(root, '.awesome-readme', 'assets');
}

export function manifestPath(root: string): string {
  return path.join(root, '.awesome-readme', 'assets.json');
}

export function readManifest(root: string): Asset[] {
  return readJson<Asset[]>(manifestPath(root)) ?? [];
}

export function writeManifest(root: string, assets: Asset[]): void {
  const sorted = [...assets].sort((a, b) => a.id.localeCompare(b.id));
  writeJson(manifestPath(root), sorted);
}

export function saveUrlAsset(
  root: string,
  input: {
    id: string;
    kind: AssetKind;
    url: string;
    alt: string;
    width: number;
    height: number;
    provider: string;
    license: string;
    costUsd?: number;
  },
): Asset {
  const asset: Asset = {
    id: input.id.replace(/[^a-zA-Z0-9._-]+/g, '-'),
    kind: input.kind,
    path: input.url,
    alt: input.alt,
    width: input.width,
    height: input.height,
    provider: input.provider,
    license: input.license,
    costUsd: input.costUsd ?? 0,
    hash: crypto.createHash('sha256').update(input.url).digest('hex'),
    createdAt: new Date().toISOString(),
    external: true,
    url: input.url,
  };
  const existing = readManifest(root).filter((item) => item.id !== asset.id);
  writeManifest(root, [...existing, asset]);
  return asset;
}

export function saveAsset(root: string, input: SaveAssetInput): Asset {
  ensureDir(assetsDir(root));
  const safeId = input.id.replace(/[^a-zA-Z0-9._-]+/g, '-');
  const relative = `.awesome-readme/assets/${safeId}.${input.ext.replace(/^\./, '')}`;
  const absolute = path.join(root, relative);
  if (typeof input.content === 'string') {
    fs.writeFileSync(absolute, input.content, 'utf8');
  } else {
    fs.writeFileSync(absolute, input.content);
  }

  const hash =
    input.hash ??
    crypto.createHash('sha256').update(input.content).digest('hex');

  const asset: Asset = {
    id: safeId,
    kind: input.kind,
    path: relative,
    alt: input.alt,
    width: input.width,
    height: input.height,
    provider: input.provider,
    license: input.license,
    attribution: input.attribution,
    costUsd: input.costUsd ?? 0,
    hash,
    createdAt: new Date().toISOString(),
    external: Boolean(input.external),
    url: input.url,
  };

  const existing = readManifest(root).filter((item) => item.id !== asset.id);
  writeManifest(root, [...existing, asset]);
  return asset;
}
