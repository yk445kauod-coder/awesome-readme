import type { PlanSection, ReadmePlan, Theme } from './types.js';

export interface RenderAssets {
  heroLight?: string;
  heroDark?: string;
  social?: string;
  badges?: Record<string, string>;
  demo?: string;
}

export interface RenderOptions {
  repoUrl?: string | null;
  footer?: boolean;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim();
}

function table(columns: string[], rows: string[][]): string {
  const header = `| ${columns.map(escapeCell).join(' | ')} |`;
  const divider = `| ${columns.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => `| ${row.map(escapeCell).join(' | ')} |`).join('\n');
  return `${header}\n${divider}\n${body}`;
}

function fence(code: string, lang: string): string {
  const longest = Math.max(3, ...(code.match(/`+/g) ?? []).map((run) => run.length + 1));
  const marker = '`'.repeat(longest);
  return `${marker}${lang}\n${code.replace(/\n+$/, '')}\n${marker}`;
}

function renderSection(section: PlanSection, assets: RenderAssets): string {
  const parts: string[] = [`## ${section.title}`];
  if (section.text && section.kind !== 'details') parts.push(section.text);

  switch (section.kind) {
    case 'prose':
      break;
    case 'table':
      if (section.columns && section.rows) {
        parts.push(table(section.columns, section.rows));
      }
      break;
    case 'code':
      if (section.code) {
        parts.push(fence(section.code, section.lang ?? 'text'));
      }
      break;
    case 'list':
      if (section.items) {
        parts.push(section.items.map((item) => `- ${item}`).join('\n'));
      }
      break;
    case 'details': {
      if (section.text) {
        const body = section.code ?? section.items?.join('\n') ?? '';
        parts.push(`<details>\n<summary>${section.text}</summary>\n\n${body}\n\n</details>`);
      }
      break;
    }
    case 'asset': {
      const source = section.asset === 'demo' ? assets.demo : section.asset;
      if (source) {
        parts.push(`![${section.title}](${source})`);
      }
      break;
    }
    case 'faq':
      if (section.items) parts.push(section.items.join('\n\n'));
      break;
    case 'facts':
    case 'commands':
      break;
  }

  return parts.join('\n\n');
}

export function renderReadme(
  plan: ReadmePlan,
  theme: Theme,
  assets: RenderAssets,
  options: RenderOptions = {},
): string {
  const blocks: string[] = [];
  const topDemo = plan.hero.assetId === 'demo' && assets.demo ? assets.demo : null;

  if (topDemo) {
    blocks.push(`<h1 align="center">${plan.name}</h1>`);
    blocks.push(`<p align="center"><img src="${topDemo}" alt="${plan.name} — ${plan.tagline}" width="1000"></p>`);
    blocks.push('<p align="center"><sub>Illustrative terminal demo; the commands and numbers are real.</sub></p>');
  } else if (assets.heroLight || assets.heroDark) {
    const light = assets.heroLight ?? assets.heroDark;
    const dark = assets.heroDark ?? assets.heroLight;
    blocks.push(`<h1 align="center">${plan.name}</h1>`);
    blocks.push(
      `<p align="center">\n  <picture>\n    <source media="(prefers-color-scheme: dark)" srcset="${dark}">\n    <img src="${light}" alt="${plan.name} — ${plan.tagline}" width="1200">\n  </picture>\n</p>`,
    );
  } else {
    blocks.push(`# ${plan.name}`);
  }

  blocks.push(`<p align="center"><strong>${plan.tagline}</strong></p>`);

  if (plan.badges.length > 0) {
    const badges = plan.badges.map((badge) => {
      const src = badge.mode === 'live' ? badge.url : assets.badges?.[badge.id];
      if (!src) return '';
      const image = `<img src="${src}" alt="${badge.alt}">`;
      if (badge.id === 'npm' && plan.badges.some((b) => b.id === 'npm')) {
        return `<a href="https://www.npmjs.com/package/${encodeURIComponent(plan.packageName)}">${image}</a>`;
      }
      return image;
    });
    const row = badges.filter(Boolean).join('\n  ');
    if (row) blocks.push(`<p align="center">\n  ${row}\n</p>`);
  }

  for (const section of plan.sections) {
    if (topDemo && section.kind === 'asset' && section.asset === assets.demo) continue;
    blocks.push(renderSection(section, assets));
  }

  if (options.repoUrl) {
    blocks.push(`---\n\n<p align="center"><a href="${options.repoUrl}">${options.repoUrl.replace(/^https?:\/\//, '')}</a></p>`);
  }

  if (options.footer !== false) {
    blocks.push(`<sub>README generated and verified with Awesome README.</sub>`);
  }

  return blocks.filter(Boolean).join('\n\n') + '\n';
}
