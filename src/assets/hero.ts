import { escapeXml, sha256 } from '../core/fs.js';
import { paletteFor } from '../themes/index.js';
import type { Theme } from '../core/types.js';

export interface HeroOptions {
  name: string;
  tagline: string;
  version?: string | null;
  repoUrl?: string | null;
  command?: string | null;
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + '\u2026';
}

function seed(value: string): number {
  return parseInt(sha256(value).slice(0, 8), 16);
}

function nameSize(name: string): number {
  if (name.length <= 12) return 88;
  if (name.length <= 18) return 70;
  if (name.length <= 26) return 54;
  if (name.length <= 34) return 42;
  return 34;
}

function svg(width: number, height: number, title: string, desc: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="awesome-readme-title awesome-readme-desc"><title id="awesome-readme-title">${escapeXml(title)}</title><desc id="awesome-readme-desc">${escapeXml(desc)}</desc>${body}</svg>`;
}

function minimal(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark'): string {
  const p = paletteFor(theme, mode);
  const s = seed(opts.name);
  const cx = 900 + (s % 140);
  const cy = 70 + (s % 90);
  const size = nameSize(opts.name);
  const grid = Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="320"/>`).join('');
  const rows = Array.from({ length: 4 }, (_, i) => `<line x1="0" y1="${i * 80}" x2="1200" y2="${i * 80}"/>`).join('');
  const version = opts.version ? `<rect x="${1200 - 72 - 92}" y="44" width="92" height="32" rx="16" fill="${p.card}" stroke="${p.line}"/><text x="${1200 - 72 - 46}" y="65" text-anchor="middle" font-family="${escapeXml(theme.font.mono)}" font-size="14" fill="${p.muted}">v${escapeXml(opts.version)}</text>` : '';
  const repo = opts.repoUrl ? `<text x="72" y="296" font-family="${escapeXml(theme.font.mono)}" font-size="13" fill="${p.muted}">${escapeXml(opts.repoUrl.replace(/^https?:\/\//, ''))}</text>` : '';
  return svg(1200, 320, opts.name, opts.tagline, `
<rect width="1200" height="320" fill="${p.bg}"/>
<g stroke="${p.line}" stroke-width="1" opacity="0.5">${grid}${rows}</g>
<circle cx="${cx}" cy="${cy}" r="170" fill="${p.accent}" opacity="0.09"/>
<circle cx="${cx}" cy="${cy}" r="72" fill="${p.accent}" opacity="0.13"/>
<text x="72" y="${150 + Math.round(size / 3)}" font-family="${escapeXml(theme.font.display)}" font-size="${size}" font-weight="750" letter-spacing="-2" fill="${p.ink}">${escapeXml(truncate(opts.name, 34))}</text>
<text x="72" y="218" font-family="${escapeXml(theme.font.body)}" font-size="22" fill="${p.muted}">${escapeXml(truncate(opts.tagline, 82))}</text>
<rect x="72" y="240" width="64" height="4" rx="2" fill="${p.accent}"/>
${version}
${repo}
`);
}

function bold(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark'): string {
  const p = paletteFor(theme, mode);
  const size = Math.min(96, nameSize(opts.name) + 6);
  const stripes = Array.from({ length: 9 }, (_, i) => `<line x1="${860 + i * 44}" y1="320" x2="${860 + i * 44 + 160}" y2="0" stroke="#ffffff" stroke-width="10" opacity="0.12"/>`).join('');
  const version = opts.version ? `<text x="884" y="288" font-family="${escapeXml(theme.font.mono)}" font-size="18" fill="#ffffff" opacity="0.95">v${escapeXml(opts.version)}</text>` : '';
  return svg(1200, 320, opts.name, opts.tagline, `
<rect width="1200" height="320" fill="${p.bg}"/>
<rect x="840" width="360" height="320" fill="${p.accent}"/>
${stripes}
<text x="884" y="150" font-family="${escapeXml(theme.font.display)}" font-size="120" font-weight="900" fill="#ffffff" opacity="0.9">//</text>
${version}
<text x="70" y="${158 + Math.round(size / 3)}" font-family="${escapeXml(theme.font.display)}" font-size="${size}" font-weight="900" letter-spacing="-3" fill="${p.accent}" opacity="0.9" transform="translate(6 6)">${escapeXml(truncate(opts.name.toUpperCase(), 22))}</text>
<text x="70" y="${158 + Math.round(size / 3)}" font-family="${escapeXml(theme.font.display)}" font-size="${size}" font-weight="900" letter-spacing="-3" fill="${p.ink}">${escapeXml(truncate(opts.name.toUpperCase(), 22))}</text>
<text x="72" y="236" font-family="${escapeXml(theme.font.body)}" font-size="21" fill="${p.muted}">${escapeXml(truncate(opts.tagline, 74))}</text>
`);
}

function terminal(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark'): string {
  const bg = '#0d1117';
  const ink = '#c9d1d9';
  const accent = mode === 'dark' ? '#3fb950' : '#2ea043';
  const muted = '#8b949e';
  const line = '#30363d';
  const title = truncate(opts.name, 26);
  const tagline = truncate(opts.tagline, 78);
  const version = opts.version ?? '0.0.0';
  const command = opts.command ?? `whoami`;
  const anim = `<style>@keyframes awesome-readme-blink{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes awesome-readme-pulse{0%,100%{opacity:1}50%{opacity:.25}}.awesome-readme-cursor{animation:awesome-readme-blink 1.1s step-end infinite}.awesome-readme-dot{animation:awesome-readme-pulse 2.4s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.awesome-readme-cursor,.awesome-readme-dot{animation:none}}</style>`;
  return svg(1200, 320, opts.name, opts.tagline, `
${anim}
<rect width="1200" height="320" fill="${bg}"/>
<rect width="1200" height="44" fill="#161b22"/>
<circle cx="28" cy="22" r="6" fill="#ff5f56"/><circle cx="48" cy="22" r="6" fill="#ffbd2e"/><circle cx="68" cy="22" r="6" fill="#27c93f"/>
<circle class="awesome-readme-dot" cx="1140" cy="22" r="5" fill="${accent}"/>
<text x="600" y="27" text-anchor="middle" font-family="${escapeXml(theme.font.mono)}" font-size="14" fill="${muted}">${escapeXml(title)} \u2014 bash</text>
<text x="40" y="104" font-family="${escapeXml(theme.font.mono)}" font-size="22" fill="${accent}">$ ${escapeXml(command)}</text>
<text x="40" y="140" font-family="${escapeXml(theme.font.mono)}" font-size="22" fill="${ink}">&gt; ${escapeXml(title)}</text>
<text x="40" y="194" font-family="${escapeXml(theme.font.mono)}" font-size="18" fill="${accent}">$ cat tagline.txt</text>
<text x="40" y="224" font-family="${escapeXml(theme.font.mono)}" font-size="18" fill="${ink}">&gt; ${escapeXml(tagline)}</text>
<text x="40" y="278" font-family="${escapeXml(theme.font.mono)}" font-size="18" fill="${accent}">$ version</text>
<text x="40" y="304" font-family="${escapeXml(theme.font.mono)}" font-size="16" fill="${muted}">&gt; v${escapeXml(version)}</text>
<rect class="awesome-readme-cursor" x="1180" y="196" width="10" height="22" fill="${accent}"/>
<g stroke="${line}" stroke-width="1" opacity="0.4"><line x1="0" y1="284" x2="1180" y2="284"/></g>
`);
}

function editorial(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark'): string {
  const p = paletteFor(theme, mode);
  const size = Math.min(82, nameSize(opts.name));
  const initial = (opts.name.trim()[0] ?? 'D').toUpperCase();
  const version = opts.version ? `<text x="1128" y="76" text-anchor="end" font-family="${escapeXml(theme.font.mono)}" font-size="13" letter-spacing="2" fill="${p.muted}">VOL. ${escapeXml(opts.version)}</text>` : '';
  const repo = opts.repoUrl ? `<text x="72" y="300" font-family="${escapeXml(theme.font.mono)}" font-size="12" letter-spacing="1" fill="${p.muted}">${escapeXml(opts.repoUrl.replace(/^https?:\/\//, ''))}</text>` : '';
  return svg(1200, 320, opts.name, opts.tagline, `
<rect width="1200" height="320" fill="${p.bg}"/>
<text x="72" y="62" font-family="${escapeXml(theme.font.mono)}" font-size="12" letter-spacing="3" fill="${p.accent}">PROJECT NOTE</text>
${version}
<text x="1060" y="300" text-anchor="end" font-family="${escapeXml(theme.font.display)}" font-size="290" font-weight="700" fill="${p.accent}" opacity="0.08">${escapeXml(initial)}</text>
<text x="70" y="${170 + Math.round(size / 3)}" font-family="${escapeXml(theme.font.display)}" font-size="${size}" font-weight="600" letter-spacing="-1.5" fill="${p.ink}">${escapeXml(truncate(opts.name, 30))}</text>
<rect x="72" y="196" width="1056" height="1" fill="${p.line}"/>
<text x="72" y="238" font-family="${escapeXml(theme.font.display)}" font-size="21" font-style="italic" fill="${p.muted}">${escapeXml(truncate(opts.tagline, 88))}</text>
${repo}
<rect x="72" y="40" width="1056" height="2" fill="${p.ink}"/>
<rect x="72" y="276" width="1056" height="1" fill="${p.line}"/>
`);
}

function playful(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark'): string {
  const p = paletteFor(theme, mode);
  const size = Math.min(76, nameSize(opts.name));
  const version = opts.version ? `<g><rect x="${1200 - 72 - 96}" y="62" width="96" height="34" rx="17" fill="${p.accent}" opacity="0.16"/><text x="${1200 - 72 - 48}" y="84" text-anchor="middle" font-family="${escapeXml(theme.font.mono)}" font-size="14" fill="${p.accent}">v${escapeXml(opts.version)}</text></g>` : '';
  const star = (x: number, y: number, r: number, color: string) => `<path d="M ${x} ${y - r} L ${x + r * 0.28} ${y - r * 0.28} L ${x + r} ${y} L ${x + r * 0.28} ${y + r * 0.28} L ${x} ${y + r} L ${x - r * 0.28} ${y + r * 0.28} L ${x - r} ${y} L ${x - r * 0.28} ${y - r * 0.28} Z" fill="${color}"/>`;
  return svg(1200, 320, opts.name, opts.tagline, `
<rect width="1200" height="320" fill="${p.bg}"/>
<circle cx="1040" cy="70" r="120" fill="${p.accent}" opacity="0.16"/>
<circle cx="1130" cy="250" r="80" fill="${p.accent}" opacity="0.12"/>
<circle cx="940" cy="260" r="40" fill="${p.accent}" opacity="0.1"/>
${star(1010, 120, 16, p.accent)}
${star(1090, 200, 10, p.accent)}
<rect x="48" y="44" width="1104" height="232" rx="34" fill="${p.card}" stroke="${p.line}" stroke-width="2"/>
<text x="76" y="${150 + Math.round(size / 3)}" font-family="${escapeXml(theme.font.display)}" font-size="${size}" font-weight="800" fill="${p.ink}">${escapeXml(truncate(opts.name, 28))}</text>
<text x="78" y="224" font-family="${escapeXml(theme.font.body)}" font-size="21" fill="${p.muted}">${escapeXml(truncate(opts.tagline, 80))}</text>
${version}
`);
}

export function renderHero(theme: Theme, opts: HeroOptions, mode: 'light' | 'dark' = 'light'): string {
  switch (theme.heroStyle) {
    case 'bold':
      return bold(theme, opts, mode);
    case 'terminal':
      return terminal(theme, opts, mode);
    case 'editorial':
      return editorial(theme, opts, mode);
    case 'playful':
      return playful(theme, opts, mode);
    case 'minimal':
    default:
      return minimal(theme, opts, mode);
  }
}
