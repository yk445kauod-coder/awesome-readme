import type { AssetRequest } from '../core/types.js';

export interface AdapterResult {
  content: string | Buffer;
  ext: string;
  width: number;
  height: number;
  license: string;
  costUsd: number;
  url?: string;
}

async function openaiImage(req: AssetRequest, key: string): Promise<AdapterResult> {
  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt: req.prompt ?? 'A clean, abstract technical illustration for a software project.',
      size: '1536x1024',
      n: 1,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI Images responded ${response.status}`);
  const data = (await response.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
  const first = data.data?.[0];
  if (first?.b64_json) {
    return {
      content: Buffer.from(first.b64_json, 'base64'),
      ext: 'png',
      width: 1536,
      height: 1024,
      license: 'Provider terms',
      costUsd: 0.04,
    };
  }
  if (first?.url) {
    const image = await fetch(first.url);
    return {
      content: Buffer.from(await image.arrayBuffer()),
      ext: 'png',
      width: 1536,
      height: 1024,
      license: 'Provider terms',
      costUsd: 0.04,
    };
  }
  throw new Error('OpenAI Images returned no image.');
}

async function screenshotOne(req: AssetRequest, key: string): Promise<AdapterResult> {
  const width = req.width ?? 1280;
  const height = req.height ?? 800;
  const target = req.url ?? '';
  const query = new URLSearchParams({
    access_key: key,
    url: target,
    format: 'png',
    viewport_width: String(width),
    viewport_height: String(height),
  });
  const response = await fetch(`https://api.screenshotone.com/take?${query.toString()}`);
  if (!response.ok) throw new Error(`ScreenshotOne responded ${response.status}`);
  return {
    content: Buffer.from(await response.arrayBuffer()),
    ext: 'png',
    width,
    height,
    license: 'Provider terms',
    costUsd: 0.01,
  };
}

async function kroki(req: AssetRequest): Promise<AdapterResult> {
  const diagram = req.meta?.diagram ?? 'mermaid';
  const response = await fetch(`https://kroki.io/${encodeURIComponent(diagram)}/svg`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: req.source ?? '',
  });
  if (!response.ok) throw new Error(`Kroki responded ${response.status}`);
  return {
    content: await response.text(),
    ext: 'svg',
    width: req.width ?? 1200,
    height: req.height ?? 700,
    license: 'Diagram source: user; renderer: Kroki',
    costUsd: 0,
  };
}

async function iconify(req: AssetRequest): Promise<AdapterResult> {
  const icon = req.meta?.icon ?? 'lucide:rocket';
  const [prefix, name] = icon.split(':');
  const response = await fetch(
    `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?height=${req.height ?? 128}`,
  );
  if (!response.ok) throw new Error(`Iconify responded ${response.status}`);
  return {
    content: await response.text(),
    ext: 'svg',
    width: req.width ?? 128,
    height: req.height ?? 128,
    license: 'Icon set license (see Iconify)',
    costUsd: 0,
  };
}

async function quickchart(req: AssetRequest): Promise<AdapterResult> {
  const chart = req.source ? JSON.parse(req.source) : { type: 'bar', data: { labels: [], datasets: [] } };
  const response = await fetch('https://quickchart.io/chart', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chart, width: req.width ?? 800, height: req.height ?? 400 }),
  });
  if (!response.ok) throw new Error(`QuickChart responded ${response.status}`);
  return {
    content: Buffer.from(await response.arrayBuffer()),
    ext: 'png',
    width: req.width ?? 800,
    height: req.height ?? 400,
    license: 'Chart spec: user; renderer: QuickChart',
    costUsd: 0,
  };
}

function shields(req: AssetRequest): AdapterResult {
  const label = encodeURIComponent(req.meta?.label ?? 'badge');
  const value = encodeURIComponent(req.meta?.value ?? '');
  const color = (req.meta?.color ?? 'blue').replace('#', '');
  const style = req.meta?.style ?? 'flat';
  return {
    content: '',
    ext: 'svg',
    width: 0,
    height: 0,
    license: 'CC0',
    costUsd: 0,
    url: `https://img.shields.io/badge/${label}-${value}-${color}?style=${style}`,
  };
}

export async function runExternalProvider(providerId: string, req: AssetRequest, key: string): Promise<AdapterResult> {
  switch (providerId) {
    case 'openai-image':
      return openaiImage(req, key);
    case 'screenshotone':
      return screenshotOne(req, key);
    case 'kroki':
      return kroki(req);
    case 'iconify':
      return iconify(req);
    case 'quickchart':
      return quickchart(req);
    case 'shields':
      return shields(req);
    default:
      throw new Error(`Provider "${providerId}" is declared but not implemented in v1.`);
  }
}
