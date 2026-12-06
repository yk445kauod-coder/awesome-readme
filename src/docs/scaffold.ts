import path from 'node:path';
import { exists, writeText } from '../core/fs.js';
import { pmInstall, pmRun, pmTest } from '../core/commands.js';
import { primaryKind } from '../core/profile.js';
import type { RepoProfile } from '../core/types.js';

export type DocsFramework = 'plain' | 'mintlify' | 'starlight' | 'fumadocs';

export interface ScaffoldOptions {
  framework?: DocsFramework;
  force?: boolean;
}

export interface ScaffoldResult {
  files: string[];
  skipped: string[];
}

function frontmatter(title: string, description: string): string {
  return `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\n---\n\n`;
}

function fence(code: string, lang = 'bash'): string {
  return '```' + lang + '\n' + code.replace(/\n+$/, '') + '\n```';
}

function table(columns: string[], rows: string[][]): string {
  const escape = (value: string) => value.replace(/\|/g, '\\|');
  return `| ${columns.map(escape).join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows
    .map((row) => `| ${row.map(escape).join(' | ')} |`)
    .join('\n')}`;
}

function writeIf(
  root: string,
  file: string,
  content: string,
  force: boolean,
  result: ScaffoldResult,
): void {
  const absolute = path.join(root, file);
  if (exists(absolute) && !force) {
    result.skipped.push(file);
    return;
  }
  writeText(absolute, content);
  result.files.push(file);
}

function installLine(profile: RepoProfile): string | null {
  if (!profile.hasManifest) return null;
  const kind = primaryKind(profile);
  if (kind === 'library' && !profile.private && profile.name) {
    switch (profile.packageManager) {
      case 'pnpm':
        return `pnpm add ${profile.name}`;
      case 'yarn':
        return `yarn add ${profile.name}`;
      case 'bun':
        return `bun add ${profile.name}`;
      default:
        return `npm install ${profile.name}`;
    }
  }
  if (kind === 'cli' && profile.bins.length > 0 && !profile.private && profile.name) {
    return `npx -y -p ${profile.name} ${profile.bins[0]} --help`;
  }
  return pmInstall(profile.packageManager);
}

function about(profile: RepoProfile): string {
  if (profile.description.trim()) return profile.description.trim();
  if (profile.language === 'Unknown') return `${profile.displayName} is the project in this repository.`;
  return `${profile.displayName} is a ${profile.language} project.`;
}

export function scaffoldDocs(
  root: string,
  profile: RepoProfile,
  options: ScaffoldOptions = {},
): ScaffoldResult {
  const framework = options.framework ?? 'plain';
  const force = options.force ?? false;
  const result: ScaffoldResult = { files: [], skipped: [] };
  const install = installLine(profile);

  const highlights: string[] = [];
  if (profile.facts.zeroDependencies) highlights.push('Zero runtime dependencies.');
  if (profile.facts.typescript) highlights.push('Written in TypeScript.');
  if (profile.facts.hasTests) highlights.push(`Includes ${profile.tests.files} test file${profile.tests.files === 1 ? '' : 's'}.`);
  if (profile.facts.hasCi) highlights.push('CI configured.');
  if (profile.license) highlights.push(`${profile.license} licensed.`);

  const index = `${frontmatter(profile.displayName, about(profile))}# ${profile.displayName}

${about(profile)}

${highlights.length > 0 ? `## Highlights\n\n${highlights.map((item) => `- ${item}`).join('\n')}\n\n` : ''}${
    install ? `## Install\n\n${fence(install)}\n\n` : ''
  }## Next steps

- [Quick start](./quickstart.md)
- [Configuration](./configuration.md)
- [API reference](./api.md)
- [Contributing](./contributing.md)
`;

  const quickstartParts = [`${frontmatter('Quick start', `Get ${profile.displayName} running.`)}# Quick start\n`];
  if (install) quickstartParts.push(`## Install\n\n${fence(install)}\n`);
  const runnable = profile.scripts.filter((script) => ['dev', 'start', 'build', 'test'].includes(script.name));
  if (runnable.length > 0) {
    quickstartParts.push(
      `## Run\n\n${fence(
        runnable
          .map((script) => (script.name === 'test' ? pmTest(profile.packageManager) : pmRun(profile.packageManager, script.name)))
          .join('\n'),
      )}\n`,
    );
  }
  const installStem = install ? install.replace(/\s+--help$/, '').trim() : null;
  for (const example of profile.examples
    .filter((item) => !install || (item.code.trim() !== install.trim() && item.code.trim() !== installStem))
    .slice(0, 2)) {
    quickstartParts.push(`## ${quickstartParts.filter((part) => part.startsWith('## Example')).length === 0 ? 'Example' : 'More examples'}\n\n${fence(example.code, example.lang)}\n`);
  }
  if (quickstartParts.length === 1) {
    quickstartParts.push('No install or run commands were detected in this repository.\n');
  }

  const configurationParts = [`${frontmatter('Configuration', `Settings and environment variables for ${profile.displayName}.`)}# Configuration\n`];
  if (profile.envVars.length > 0) {
    configurationParts.push(
      `## Environment variables\n\n${table(
        ['Variable', 'Used in', 'Documented'],
        profile.envVars.map((variable) => [
          `\`${variable.name}\``,
          variable.files.slice(0, 2).map((file) => `\`${file}\``).join(', '),
          variable.documented ? 'Yes' : 'No',
        ]),
      )}\n`,
    );
  } else {
    configurationParts.push('This project does not read environment variables.\n');
  }
  if (profile.scripts.length > 0) {
    configurationParts.push(
      `## Scripts\n\n${table(['Script', 'Command'], profile.scripts.map((script) => [`\`${script.name}\``, `\`${script.command}\``]))}\n`,
    );
  }

  const apiParts = [`${frontmatter('API reference', `Programmatic and command-line interfaces for ${profile.displayName}.`)}# API reference\n`];
  if (profile.bins.length > 0) {
    apiParts.push(`## CLI\n\n${fence(profile.bins.map((bin) => `${bin} --help`).join('\n'))}\n`);
  }
  if (profile.entryPoints.length > 0) {
    apiParts.push(`## Entry points\n\n${profile.entryPoints.map((entry) => `- \`${entry}\``).join('\n')}\n`);
  }
  const apiExample = profile.examples.find((example) => /^(js|jsx|ts|tsx|javascript|typescript)$/i.test(example.lang));
  if (apiExample) {
    apiParts.push(`## Example\n\n${fence(apiExample.code, apiExample.lang)}\n`);
  }
  if (apiParts.length === 1) {
    apiParts.push('No programmatic API or CLI was detected in this repository.\n');
  }

  const devCommands = [pmInstall(profile.packageManager)];
  if (profile.scripts.some((script) => script.name === 'build')) devCommands.push(pmRun(profile.packageManager, 'build'));
  if (profile.scripts.some((script) => script.name === 'test')) devCommands.push(pmTest(profile.packageManager));
  if (profile.scripts.some((script) => script.name === 'lint')) devCommands.push(pmRun(profile.packageManager, 'lint'));

  const contributing = `${frontmatter('Contributing', `How to contribute to ${profile.displayName}.`)}# Contributing

Contributions are welcome. Open an issue before a large change.

## Development

${fence(devCommands.join('\n'))}

${profile.repoUrl ? `## Repository\n\n${profile.repoUrl}\n` : ''}`;

  const frameworkNote =
    framework === 'mintlify'
      ? '`docs.json` at the repository root is the Mintlify navigation config.'
      : framework === 'starlight'
        ? 'Move these files to `src/content/docs/` and merge `starlight.config.snippet.mjs` into your Starlight sidebar.'
        : framework === 'fumadocs'
          ? 'Move these files to `content/docs/` and merge `fumadocs.config.snippet.ts` into your Fumadocs page tree.'
          : 'These files work with any static site generator.';

  const wiring = `${frontmatter('Documentation', 'How this docs folder is organised.')}# Documentation

This folder is plain Markdown.

- \`index.md\` — overview
- \`quickstart.md\` — install and first run
- \`configuration.md\` — environment variables and scripts
- \`api.md\` — CLI and entry points
- \`contributing.md\` — development workflow

## Framework

${frameworkNote}
`;

  writeIf(root, 'docs/index.md', index, force, result);
  writeIf(root, 'docs/quickstart.md', quickstartParts.join('\n'), force, result);
  writeIf(root, 'docs/configuration.md', configurationParts.join('\n'), force, result);
  writeIf(root, 'docs/api.md', apiParts.join('\n'), force, result);
  writeIf(root, 'docs/contributing.md', contributing, force, result);
  writeIf(root, 'docs/README.md', wiring, force, result);

  if (framework === 'mintlify') {
    const config = {
      $schema: 'https://mintlify.com/docs.json',
      name: profile.displayName,
      description: about(profile),
      navigation: [
        {
          group: 'Documentation',
          pages: ['docs/index', 'docs/quickstart', 'docs/configuration', 'docs/api', 'docs/contributing'],
        },
      ],
    };
    writeIf(root, 'docs.json', JSON.stringify(config, null, 2) + '\n', force, result);
  }

  if (framework === 'starlight') {
    const snippet = `export const docsConfig = ${JSON.stringify(
      {
        title: profile.displayName,
        description: about(profile),
        sidebar: [
          { label: 'Introduction', link: '/index/' },
          { label: 'Quick start', link: '/quickstart/' },
          { label: 'Configuration', link: '/configuration/' },
          { label: 'API reference', link: '/api/' },
          { label: 'Contributing', link: '/contributing/' },
        ],
      },
      null,
      2,
    )};\n`;
    writeIf(root, 'docs/starlight.config.snippet.mjs', snippet, force, result);
  }

  if (framework === 'fumadocs') {
    const snippet = `export const docsConfig = ${JSON.stringify(
      {
        title: profile.displayName,
        description: about(profile),
        pages: ['index', 'quickstart', 'configuration', 'api', 'contributing'],
      },
      null,
      2,
    )};\n`;
    writeIf(root, 'docs/fumadocs.config.snippet.ts', snippet, force, result);
  }

  return result;
}
