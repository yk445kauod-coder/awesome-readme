function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[char] ?? char));
}
import type { MotionScene, MotionTone, NormalizedMotionSpec } from './types.js';

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + '…';
}

function toneColor(tone: MotionTone | undefined, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  if (tone === 'prompt' || tone === 'ok') return p.accent;
  if (tone === 'info') return p.accent2;
  if (tone === 'muted') return p.muted;
  if (tone === 'score') return p.score;
  return p.ink;
}

function titleScene(scene: Extract<MotionScene, { kind: 'title' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const title = truncate(scene.title, 26);
  return `
    <text x="600" y="250" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="72" font-weight="750" letter-spacing="-3" fill="${p.accent}">${escapeXml(title)}</text>
    <text x="600" y="306" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="24" fill="${p.muted}">${escapeXml(truncate(scene.subtitle ?? spec.tagline, 74))}</text>
    <rect x="540" y="334" width="120" height="4" rx="2" fill="${p.accent2}"/>
    ${scene.meta ? `<text x="600" y="374" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" fill="${p.muted}">${escapeXml(truncate(scene.meta, 78))}</text>` : ''}
  `;
}

function terminalScene(scene: Extract<MotionScene, { kind: 'terminal' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const lines = scene.lines.slice(0, 10);
  const width = 820;
  const height = 92 + lines.length * 30;
  const x = (spec.width - width) / 2;
  const y = (spec.height - height) / 2 + 18;
  const rows = lines
    .map((line, index) => {
      const color = toneColor(line.tone, spec);
      const weight = line.tone === 'score' ? 700 : 500;
      return `<text x="${x + 28}" y="${y + 72 + index * 30}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="15" font-weight="${weight}" fill="${color}">${escapeXml(truncate(line.text, 86))}</text>`;
    })
    .join('');
  return `
    ${scene.title ? `<text x="${spec.width / 2}" y="${y - 26}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" letter-spacing="2" fill="${p.muted}">${escapeXml(scene.title.toUpperCase())}</text>` : ''}
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="18" fill="#020617" stroke="${p.line}"/>
    <rect x="${x}" y="${y}" width="${width}" height="40" rx="18" fill="${p.panel}"/>
    <rect x="${x}" y="${y + 22}" width="${width}" height="18" fill="${p.panel}"/>
    <circle cx="${x + 26}" cy="${y + 20}" r="5" fill="#fb7185"/>
    <circle cx="${x + 44}" cy="${y + 20}" r="5" fill="#fbbf24"/>
    <circle cx="${x + 62}" cy="${y + 20}" r="5" fill="${p.accent}"/>
    <text x="${x + 84}" y="${y + 25}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" fill="${p.muted}">${escapeXml(spec.title.toLowerCase().replace(/\s+/g, '-'))} — zsh</text>
    ${rows}
    <rect x="${x + 28}" y="${y + 72 + lines.length * 30 - 16}" width="8" height="15" fill="${p.accent}" opacity="0.9"/>
  `;
}

function statsScene(scene: Extract<MotionScene, { kind: 'stats' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const stats = scene.stats.slice(0, 4);
  const gap = 18;
  const width = Math.min(820, (spec.width - 160 - gap * (stats.length - 1)) / stats.length);
  const totalWidth = width * stats.length + gap * (stats.length - 1);
  const x0 = (spec.width - totalWidth) / 2;
  const y = 230;
  const cards = stats
    .map((stat, index) => {
      const x = x0 + index * (width + gap);
      const color = toneColor(stat.tone, spec);
      return `<g>
        <rect x="${x}" y="${y}" width="${width}" height="150" rx="18" fill="${p.panel}" stroke="${p.line}"/>
        <text x="${x + 22}" y="${y + 76}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="40" font-weight="700" fill="${color}">${escapeXml(truncate(stat.value, 8))}</text>
        <text x="${x + 22}" y="${y + 108}" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="13" fill="${p.muted}">${escapeXml(truncate(stat.label, 20))}</text>
      </g>`;
    })
    .join('');
  return `
    ${scene.title ? `<text x="${spec.width / 2}" y="${y - 38}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" letter-spacing="2" fill="${p.muted}">${escapeXml(scene.title.toUpperCase())}</text>` : ''}
    ${cards}
  `;
}

function cardsScene(scene: Extract<MotionScene, { kind: 'cards' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const cards = scene.cards.slice(0, 3);
  const gap = 18;
  const width = (spec.width - 160 - gap * (cards.length - 1)) / cards.length;
  const y = 220;
  const body = cards
    .map((card, index) => {
      const x = 80 + index * (width + gap);
      return `<g>
        <rect x="${x}" y="${y}" width="${width}" height="180" rx="18" fill="${p.panel}" stroke="${p.line}"/>
        <rect x="${x + 20}" y="${y + 22}" width="36" height="4" rx="2" fill="${index === 0 ? p.accent : index === 1 ? p.accent2 : p.score}"/>
        <text x="${x + 20}" y="${y + 62}" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="20" font-weight="650" fill="${p.ink}">${escapeXml(truncate(card.title, 24))}</text>
        <text x="${x + 20}" y="${y + 92}" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="13" fill="${p.muted}">${escapeXml(truncate(card.body, 70))}</text>
      </g>`;
    })
    .join('');
  return `
    ${scene.title ? `<text x="${spec.width / 2}" y="${y - 34}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" letter-spacing="2" fill="${p.muted}">${escapeXml(scene.title.toUpperCase())}</text>` : ''}
    ${body}
  `;
}

function scoreScene(scene: Extract<MotionScene, { kind: 'score' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const value = Math.round(scene.value);
  const grade = scene.grade ?? (value >= 90 ? 'A' : value >= 80 ? 'B' : value >= 70 ? 'C' : value >= 60 ? 'D' : 'F');
  const notes = (scene.notes ?? []).slice(0, 3);
  const y = 188;
  const noteText = notes
    .map((note, index) => `<text x="${spec.width / 2}" y="${y + 202 + index * 26}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" fill="${p.muted}">${escapeXml(truncate(note, 64))}</text>`)
    .join('');
  return `
    <text x="${spec.width / 2}" y="${y - 12}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" letter-spacing="2" fill="${p.muted}">${escapeXml((scene.title ?? 'README score').toUpperCase())}</text>
    <text x="${spec.width / 2}" y="${y + 100}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="118" font-weight="750" letter-spacing="-4" fill="${p.score}">${value}<tspan font-size="36" fill="${p.muted}">/100</tspan></text>
    <text x="${spec.width / 2}" y="${y + 148}" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="16" fill="${p.ink}">grade ${escapeXml(grade)}</text>
    <rect x="${spec.width / 2 - 160}" y="${y + 168}" width="320" height="8" rx="4" fill="${p.line}"/>
    <rect x="${spec.width / 2 - 160}" y="${y + 168}" width="${(320 * value) / 100}" height="8" rx="4" fill="${p.score}"/>
    ${noteText}
  `;
}

function codeScene(scene: Extract<MotionScene, { kind: 'code' }>, spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const lines = scene.lines.slice(0, 10);
  const width = 840;
  const height = 96 + lines.length * 28;
  const x = (spec.width - width) / 2;
  const y = (spec.height - height) / 2 + 18;
  const rows = lines
    .map(
      (line, index) =>
        `<text x="${x + 28}" y="${y + 76 + index * 28}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="14" fill="${p.ink}"><tspan fill="${p.muted}">${String(index + 1).padStart(2, '0')}  </tspan>${escapeXml(truncate(line, 82))}</text>`,
    )
    .join('');
  return `
    ${scene.title ? `<text x="${spec.width / 2}" y="${y - 26}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="13" letter-spacing="2" fill="${p.muted}">${escapeXml(scene.title.toUpperCase())}</text>` : ''}
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="18" fill="#020617" stroke="${p.line}"/>
    <rect x="${x}" y="${y}" width="${width}" height="40" rx="18" fill="${p.panel}"/>
    <rect x="${x}" y="${y + 22}" width="${width}" height="18" fill="${p.panel}"/>
    <circle cx="${x + 26}" cy="${y + 20}" r="5" fill="#fb7185"/>
    <circle cx="${x + 44}" cy="${y + 20}" r="5" fill="#fbbf24"/>
    <circle cx="${x + 62}" cy="${y + 20}" r="5" fill="${p.accent}"/>
    <text x="${x + 84}" y="${y + 25}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" fill="${p.muted}">${escapeXml((scene.language ?? 'code').toUpperCase())} · ${escapeXml(spec.title.toLowerCase().replace(/\s+/g, '-'))}</text>
    ${rows}
  `;
}

function sceneContent(scene: MotionScene, spec: NormalizedMotionSpec): string {
  if (scene.kind === 'title') return titleScene(scene, spec);
  if (scene.kind === 'terminal') return terminalScene(scene, spec);
  if (scene.kind === 'stats') return statsScene(scene, spec);
  if (scene.kind === 'cards') return cardsScene(scene, spec);
  if (scene.kind === 'code') return codeScene(scene, spec);
  return scoreScene(scene, spec);
}

export function renderMotionSvg(spec: NormalizedMotionSpec): string {
  const p = spec.palette;
  const total = Math.max(0.1, spec.duration);
  const keyframes = spec.scenes
    .map((timing, index) => {
      const start = (timing.start / total) * 100;
      const inEnd = ((timing.start + Math.min(0.22, timing.duration * 0.16)) / total) * 100;
      const outStart = ((timing.start + timing.duration - Math.min(0.22, timing.duration * 0.16)) / total) * 100;
      const end = ((timing.start + timing.duration) / total) * 100;
      return `@keyframes scene-${index} { 0%, ${start.toFixed(2)}% { opacity: 0; transform: translateY(16px) scale(.985); } ${inEnd.toFixed(2)}%, ${outStart.toFixed(2)}% { opacity: 1; transform: translateY(0) scale(1); } ${end.toFixed(2)}%, 100% { opacity: 0; transform: translateY(-10px) scale(.99); } }`;
    })
    .join('\n      ');
  const groups = spec.scenes
    .map(
      (timing, index) =>
        `<g class="scene" style="animation: scene-${index} ${total}s linear infinite">${sceneContent(timing.scene, spec)}</g>`,
    )
    .join('');
  const dots = spec.scenes
    .map(
      (timing, index) =>
        `<circle cx="${spec.width / 2 - ((spec.scenes.length - 1) * 14) / 2 + index * 14}" cy="${spec.height - 36}" r="3" fill="${p.line}"><animate attributeName="fill" values="${p.line};${p.accent};${p.line}" keyTimes="0;${(timing.start / total).toFixed(3)};${((timing.start + timing.duration) / total).toFixed(3)}" dur="${total}s" repeatCount="indefinite"/></circle>`,
    )
    .join('');
  const caption = spec.caption
    ? `<text x="${spec.width / 2}" y="${spec.height - 14}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" fill="${p.muted}">${escapeXml(truncate(spec.caption, 110))}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${spec.height}" viewBox="0 0 ${spec.width} ${spec.height}" role="img" aria-labelledby="motion-title motion-desc">
  <title id="motion-title">${escapeXml(spec.title)} motion demo</title>
  <desc id="motion-desc">${escapeXml(spec.tagline)}</desc>
  <defs>
    <linearGradient id="motion-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg}"/>
      <stop offset=".55" stop-color="${p.panel}"/>
      <stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="motion-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${p.accent}"/>
      <stop offset="1" stop-color="${p.accent2}"/>
    </linearGradient>
    <radialGradient id="motion-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${p.accent}" stop-opacity=".35"/>
      <stop offset="1" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="motion-grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="${p.muted}" stroke-opacity=".08"/>
    </pattern>
    <style>
      .scene { transform-box: fill-box; transform-origin: center; }
      @keyframes progress { from { width: 0; } to { width: 100%; } }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
      ${keyframes}
      @media (prefers-reduced-motion: reduce) {
        .scene { animation: none !important; opacity: 1 !important; transform: none !important; }
        .progress { animation: none !important; width: 100% !important; }
        .cursor { animation: none !important; }
      }
    </style>
  </defs>
  <rect width="${spec.width}" height="${spec.height}" fill="url(#motion-bg)"/>
  <rect width="${spec.width}" height="${spec.height}" fill="url(#motion-grid)"/>
  <ellipse cx="${spec.width * 0.16}" cy="20" rx="300" ry="190" fill="url(#motion-glow)" filter="blur(24px)"/>
  <ellipse cx="${spec.width * 0.86}" cy="120" rx="260" ry="180" fill="${p.accent2}" opacity=".08" filter="blur(30px)"/>
  <g>
    <circle cx="42" cy="38" r="6" fill="${p.accent}"/>
    <text x="58" y="43" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="12" font-weight="600" letter-spacing="2" fill="${p.muted}">AWESOME README · MOTION</text>
    <text x="${spec.width - 42}" y="43" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" fill="${p.muted}">${escapeXml(truncate(spec.meta ?? `${spec.width}×${spec.height} · ${spec.fps}fps`, 60))}</text>
  </g>
  ${groups}
  <rect x="0" y="${spec.height - 3}" width="${spec.width}" height="3" fill="${p.line}"/>
  <rect class="progress" x="0" y="${spec.height - 3}" width="0" height="3" fill="url(#motion-line)" style="animation: progress ${total}s linear infinite"/>
  ${dots}
  ${caption}
</svg>`;
}
