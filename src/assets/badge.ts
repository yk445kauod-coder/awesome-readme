import { escapeXml } from '../core/fs.js';

export interface BadgeOptions {
  label: string;
  value: string;
  color?: string;
  style?: 'flat' | 'flat-square' | 'for-the-badge' | 'plastic';
}

function isLight(hex: string): boolean {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

function width(text: string, size: number): number {
  return Math.round(text.length * size * 0.62 + 20);
}

export function badgeDimensions(opts: BadgeOptions): { width: number; height: number } {
  const big = (opts.style ?? 'flat') === 'for-the-badge';
  const size = big ? 10 : 11;
  const label = big ? opts.label.toUpperCase() : opts.label;
  const value = big ? opts.value.toUpperCase() : opts.value;
  return { width: width(label, size) + width(value, size), height: big ? 28 : 20 };
}

export function renderBadge(opts: BadgeOptions): string {
  const color = opts.color ?? '#2563eb';
  const style = opts.style ?? 'flat';
  const big = style === 'for-the-badge';
  const height = big ? 28 : 20;
  const size = big ? 10 : 11;
  const upper = big;
  const label = upper ? opts.label.toUpperCase() : opts.label;
  const value = upper ? opts.value.toUpperCase() : opts.value;
  const lw = width(label, size);
  const vw = width(value, size);
  const total = lw + vw;
  const radius = style === 'flat-square' ? 0 : style === 'plastic' ? 4 : 3;
  const valueText = isLight(color) ? '#111111' : '#ffffff';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${height}" viewBox="0 0 ${total} ${height}" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}"><title>${escapeXml(label)}: ${escapeXml(value)}</title>
<rect x="0.5" y="0.5" width="${total - 1}" height="${height - 1}" rx="${radius}" fill="#555555" stroke="#555555"/>
<rect x="${lw}" y="0.5" width="${vw - 0.5}" height="${height - 1}" rx="${radius}" fill="${escapeXml(color)}" stroke="${escapeXml(color)}"/>
<rect x="${lw - radius}" y="0.5" width="${radius * 2}" height="${height - 1}" fill="${escapeXml(color)}"/>
<g font-family="Verdana, DejaVu Sans, sans-serif" font-size="${size}" font-weight="600" text-anchor="middle">
<text x="${lw / 2}" y="${big ? 19 : 14}" fill="#ffffff">${escapeXml(label)}</text>
<text x="${lw + vw / 2}" y="${big ? 19 : 14}" fill="${valueText}">${escapeXml(value)}</text>
</g>
</svg>`;
}
