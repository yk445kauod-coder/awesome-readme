import { escapeXml, sha256 } from '../core/fs.js';
import { paletteFor } from '../themes/index.js';
import type { Theme } from '../core/types.js';

export interface CodeCardOptions {
  code: string;
  lang?: string;
  title?: string;
  theme: Theme;
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1) + '\u2026';
}

export function renderCodeCard(options: CodeCardOptions): string {
  const { theme, code } = options;
  const p = paletteFor(theme, 'dark');
  const lines = code.replace(/\t/g, '  ').split('\n').slice(0, 24);
  const width = 1000;
  const lineHeight = 26;
  const height = 78 + Math.max(1, lines.length) * lineHeight + 24;
  const title = truncate(options.title ?? `example.${options.lang ?? 'txt'}`, 48);
  const text = lines
    .map((line, index) => `<text x="40" y="${112 + index * lineHeight}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="17" fill="${index === 0 ? '#7ee787' : p.ink}">${escapeXml(truncate(line, 96))}</text>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
<rect width="${width}" height="${height}" rx="16" fill="#0d1117"/>
<rect width="${width}" height="56" rx="16" fill="#161b22"/>
<rect y="40" width="${width}" height="16" fill="#161b22"/>
<circle cx="28" cy="28" r="6" fill="#ff5f56"/><circle cx="48" cy="28" r="6" fill="#ffbd2e"/><circle cx="68" cy="28" r="6" fill="#27c93f"/>
<text x="${width / 2}" y="34" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" fill="#8b949e">${escapeXml(title)}</text>
${text}
</svg>`;
}

export interface BarChartOptions {
  values: number[];
  labels?: string[];
  title?: string;
  theme: Theme;
}

export function renderBarChart(options: BarChartOptions): string {
  const { theme, values } = options;
  const p = paletteFor(theme, 'light');
  const width = 900;
  const height = 420;
  const pad = 64;
  const chartW = width - pad * 2;
  const chartH = height - pad * 2;
  const max = Math.max(1, ...values);
  const barWidth = Math.min(88, chartW / Math.max(1, values.length) - 16);
  const gap = (chartW - barWidth * values.length) / Math.max(1, values.length + 1);
  const bars = values
    .map((value, index) => {
      const h = Math.round((value / max) * (chartH - 20));
      const x = pad + gap + index * (barWidth + gap);
      const y = pad + chartH - h;
      const label = options.labels?.[index] ?? String(index + 1);
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="8" fill="${p.accent}" opacity="${0.55 + 0.4 * (value / max)}"/><text x="${x + barWidth / 2}" y="${pad + chartH + 24}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" fill="${p.muted}">${escapeXml(truncate(label, 12))}</text><text x="${x + barWidth / 2}" y="${y - 10}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" fill="${p.ink}">${value}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(options.title ?? 'Bar chart')}">
<rect width="${width}" height="${height}" rx="16" fill="${p.bg}"/>
<text x="${pad}" y="38" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" font-weight="700" fill="${p.ink}">${escapeXml(options.title ?? 'Bar chart')}</text>
<line x1="${pad}" y1="${pad + chartH}" x2="${width - pad}" y2="${pad + chartH}" stroke="${p.line}" stroke-width="1"/>
${bars}
</svg>`;
}

export function hashAsset(value: string): string {
  return sha256(value);
}

export function renderAbstract(theme: Theme, seedText: string, width = 1200, height = 630): string {
  const p = paletteFor(theme, 'light');
  const s = seedText.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const circles = Array.from({ length: 7 }, (_, index) => {
    const cx = 120 + ((s * (index + 3)) % (width - 240));
    const cy = 100 + ((s * (index + 5)) % (height - 200));
    const r = 40 + ((s * (index + 7)) % 180);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.accent}" opacity="0.08"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Abstract illustration"><rect width="${width}" height="${height}" fill="${p.bg}"/><g stroke="${p.line}" stroke-width="1" opacity="0.4">${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="${height}"/>`).join('')}</g>${circles}<circle cx="${width * 0.72}" cy="${height * 0.4}" r="14" fill="${p.accent}"/><circle cx="${width * 0.2}" cy="${height * 0.7}" r="8" fill="${p.ink}" opacity="0.6"/></svg>`;
}
