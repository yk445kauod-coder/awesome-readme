import { escapeXml } from '../core/fs.js';
import { paletteFor } from '../themes/index.js';
import type { Theme } from '../core/types.js';

export interface SocialOptions {
  name: string;
  tagline: string;
  version?: string | null;
  license?: string | null;
  language?: string | null;
  repoUrl?: string | null;
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + '\u2026';
}

function wrap(value: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of value.split(/\s+/).filter(Boolean)) {
    if ((line ? `${line} ${word}` : word).length > max) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pill(x: number, y: number, text: string, fill: string, color: string): string {
  const width = Math.max(64, text.length * 9 + 28);
  return `<rect x="${x}" y="${y}" width="${width}" height="36" rx="18" fill="${fill}" opacity="0.16"/><text x="${x + width / 2}" y="${y + 24}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="14" fill="${color}">${escapeXml(text)}</text>`;
}

export function renderSocial(theme: Theme, opts: SocialOptions, mode: 'light' | 'dark' = 'light'): string {
  const p = paletteFor(theme, mode);
  const name = truncate(opts.name, 26);
  const tagline = truncate(opts.tagline, 110);
  const taglineLines = wrap(tagline, 48).slice(0, 2);
  const taglineSvg = taglineLines
    .map((line, index) => `<text x="80" y="${356 + index * 40}" font-family="${escapeXml(theme.font.body)}" font-size="30" fill="${p.muted}">${escapeXml(line)}</text>`)
    .join('');
  const version = opts.version ? pill(80, 440, `v${opts.version}`, p.accent, p.accent) : '';
  const license = opts.license ? pill(opts.version ? 190 : 80, 440, opts.license, p.ink, p.ink) : '';
  const language = opts.language ? pill((opts.version ? 190 : 80) + (opts.license ? 130 : 0), 440, opts.language, p.ink, p.ink) : '';
  const repo = opts.repoUrl
    ? `<text x="80" y="560" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="18" fill="#ffffff" opacity="0.9">${escapeXml(opts.repoUrl.replace(/^https?:\/\//, ''))}</text>`
    : '';
  const mark = truncate(opts.name.trim()[0]?.toUpperCase() ?? 'D', 1);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640" role="img" aria-labelledby="awesome-readme-social-title awesome-readme-social-desc"><title id="awesome-readme-social-title">${escapeXml(opts.name)}</title><desc id="awesome-readme-social-desc">${escapeXml(opts.tagline)}</desc>
<rect width="1280" height="640" fill="${p.bg}"/>
<g stroke="${p.line}" stroke-width="1" opacity="0.45">${Array.from({ length: 14 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="640"/>`).join('')}</g>
<circle cx="1050" cy="120" r="220" fill="${p.accent}" opacity="0.1"/>
<circle cx="1150" cy="520" r="140" fill="${p.accent}" opacity="0.12"/>
<text x="1120" y="420" text-anchor="end" font-family="${escapeXml(theme.font.display)}" font-size="430" font-weight="800" fill="${p.accent}" opacity="0.1">${escapeXml(mark)}</text>
<text x="80" y="120" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="16" letter-spacing="4" fill="${p.accent}">README</text>
<text x="78" y="290" font-family="${escapeXml(theme.font.display)}" font-size="104" font-weight="800" letter-spacing="-3" fill="${p.ink}">${escapeXml(name)}</text>
${taglineSvg}
${version}${license}${language}
<rect x="0" y="520" width="1280" height="120" fill="${p.accent}"/>
${repo}
<text x="1200" y="594" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="18" fill="#ffffff" opacity="0.85">generated with awesome-readme</text>
</svg>`;
}
