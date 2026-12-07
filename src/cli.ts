#!/usr/bin/env node
import path from 'node:path';
import { execFile } from 'node:child_process';
import { Command } from 'commander';
import pc from 'picocolors';
import { version } from './index.js';
import { loadConfig } from './core/config.js';
import { readText, writeText } from './core/fs.js';
import { draftReadme, type AiProvider } from './core/ai.js';
import { buildReadme, initProject, previewProject, readPlan, scoreProject, staleDocs, verifyProject } from './core/pipeline.js';
import { scanRepo } from './core/profile.js';
import { readManifest } from './assets/manifest.js';
import { generateAsset, listProviders } from './assets/providers.js';
import { detachMotionDemo, listMotionTemplates, makeMotionDemo, planMotionDemo, validateMotionDemo, type MotionFormat } from './motion/index.js';
import { doctorProject } from './core/doctor.js';
import { generateChangelog } from './core/changelog.js';
import { generateLlms } from './core/llms.js';
import { generateAgentContext } from './core/context.js';
import { generateDocsWorkflow } from './core/ci.js';
import { scaffoldDocs, type DocsFramework } from './docs/scaffold.js';
import type { AssetKind, AwesomeReadmeConfig, ThemeName } from './core/types.js';

const program = new Command();

program
  .name('awesome-readme')
  .description('Awesome READMEs your coding agent can trust. Built for coding agents.')
  .version(version)
  .option('--root <dir>', 'repository root', process.cwd())
  .option('--allow-network', 'allow approved external asset providers')
  .option('--max-cost <usd>', 'maximum spend for external providers', '0')
  .option('--json', 'print machine-readable JSON');

function globals(cmd: Command): Record<string, unknown> {
  return cmd.optsWithGlobals() as Record<string, unknown>;
}

function resolveRoot(dir: string | undefined, cmd: Command): string {
  const options = globals(cmd);
  return path.resolve(dir ?? String(options.root ?? process.cwd()));
}

function configFor(root: string, cmd: Command): AwesomeReadmeConfig {
  const options = globals(cmd);
  const config = loadConfig(root);
  if (options.allowNetwork) config.allowNetwork = true;
  const maxCost = Number(options.maxCost ?? 0);
  if (Number.isFinite(maxCost)) config.maxCostUsd = Math.max(0, maxCost);
  return config;
}

function printJson(value: unknown): void {
  process.stdout.write(JSON.stringify(value, null, 2) + '\n');
}

function openFile(file: string): void {
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', file] : [file];
  execFile(command, args, () => undefined);
}

function collect(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

function parseVerify(value?: string): { pass: number; fail: number; warn: number; skip: number } | undefined {
  if (!value) return undefined;
  const parts = value.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) return undefined;
  return { pass: parts[0], fail: parts[1], warn: parts[2], skip: parts[3] };
}

program
  .command('init [dir]')
  .description('Scan the repository, plan, render and preview a README')
  .option('--theme <theme>', 'minimal | bold | terminal | editorial | playful')
  .option('--audience <audience>', 'who the README is for')
  .option('--tagline <tagline>', 'override the tagline')
  .option('--force', 'replace an existing .awesome-readme/readme.json')
  .action((dir: string | undefined, options: { theme?: string; audience?: string; tagline?: string; force?: boolean }, cmd: Command) => {
    const root = resolveRoot(dir, cmd);
    const config = configFor(root, cmd);
    const result = initProject(root, {
      config,
      theme: options.theme as AwesomeReadmeConfig['theme'] | undefined,
      audience: options.audience,
      tagline: options.tagline,
      existingPlan: options.force ? null : readPlan(root),
    });

    if (globals(cmd).json) {
      printJson({
        root: result.root,
        readme: result.readmePath,
        name: result.plan.name,
        theme: result.plan.theme,
        sections: result.plan.sections.map((section) => section.id),
        assets: Object.keys(result.assets.badges ?? {}),
      });
      return;
    }

    console.log(`${pc.green('✔')} README written to ${pc.cyan(path.relative(process.cwd(), result.readmePath) || 'README.md')}`);
    console.log(
      `  ${pc.bold(result.plan.name)} · ${result.plan.theme} theme · ${result.plan.sections.length} sections · ${Object.keys(result.assets.badges ?? {}).length} local badges`,
    );
    console.log(`  ${pc.dim('preview:')} awesome-readme preview   ${pc.dim('check:')} awesome-readme verify`);
  });

program
  .command('render')
  .description('Re-render the README from .awesome-readme/readme.json')
  .option('--theme <theme>', 'override the theme')
  .action((options: { theme?: string }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = buildReadme(root, {
      config: configFor(root, cmd),
      theme: options.theme as AwesomeReadmeConfig['theme'] | undefined,
      write: true,
    });

    if (globals(cmd).json) {
      printJson({ readme: result.readmePath, theme: result.plan.theme, sections: result.plan.sections.length });
      return;
    }
    console.log(`${pc.green('✔')} Re-rendered ${pc.cyan(path.relative(process.cwd(), result.readmePath) || 'README.md')}`);
  });

program
  .command('preview')
  .description('Write .awesome-readme/preview.html and print its path')
  .option('--open', 'open the preview in the default browser')
  .action((options: { open?: boolean }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = previewProject(root);
    if (globals(cmd).json) {
      printJson(result);
    } else {
      console.log(`${pc.green('✔')} Preview: ${pc.cyan(path.relative(process.cwd(), result.file))}`);
    }
    if (options.open) openFile(result.file);
  });

program
  .command('verify')
  .description('Check every command, path, badge and claim in the docs')
  .option('--ci', 'exit with code 1 when a check fails')
  .option('--network', 'check remote links (requires network)')
  .option('--quiet', 'show only warnings and failures')
  .action(async (options: { ci?: boolean; network?: boolean; quiet?: boolean }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = await verifyProject(root, {
      config: configFor(root, cmd),
      network: Boolean(options.network || globals(cmd).allowNetwork),
    });

    if (globals(cmd).json) {
      printJson(result);
    } else {
      for (const check of result.checks) {
        if (options.quiet && check.status === 'pass') continue;
        const tag =
          check.status === 'pass'
            ? pc.green('PASS')
            : check.status === 'fail'
              ? pc.red('FAIL')
              : check.status === 'warn'
                ? pc.yellow('WARN')
                : pc.dim('SKIP');
        const location = check.file ? pc.dim(` ${check.file}${check.line ? ':' + check.line : ''}`) : '';
        console.log(`${tag} ${check.message}${check.detail ? pc.dim(` — ${check.detail}`) : ''}${location}`);
      }
      const summary = result.summary;
      console.log('');
      console.log(
        `${pc.green(`pass ${summary.pass}`)} · ${pc.red(`fail ${summary.fail}`)} · ${pc.yellow(`warn ${summary.warn}`)} · ${pc.dim(`skip ${summary.skip}`)}`,
      );
    }

    if (options.ci && !result.ok) process.exitCode = 1;
  });

program
  .command('score')
  .description('Score the current README and list concrete fixes')
  .action((_options, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = scoreProject(root);
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    console.log(`${pc.bold(String(result.score))}${pc.dim('/100')}  ${pc.bold(`grade ${result.grade}`)}`);
    for (const check of result.checks) {
      const mark = check.pass ? pc.green('✔') : pc.red('✘');
      console.log(`${mark} ${check.label} ${pc.dim(`(${check.points}/${check.max})`)}`);
      if (check.fix) console.log(`  ${pc.dim(check.fix)}`);
    }
  });

program
  .command('providers')
  .description('List local and external asset providers')
  .action((_options, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const providers = listProviders(configFor(root, cmd));
    if (globals(cmd).json) {
      printJson(providers);
      return;
    }
    const rows = providers.map((provider) => ({
      id: provider.id,
      configured: provider.configured ? 'yes' : 'no',
      pricing: provider.pricing,
      privacy: provider.privacy,
      key: provider.requiresKey ?? '-',
    }));
    const widths = {
      id: Math.max(4, ...rows.map((row) => row.id.length)),
      configured: 10,
      pricing: 7,
      privacy: 14,
    };
    for (const row of rows) {
      const configured = row.configured === 'yes' ? pc.green('yes') : pc.yellow('no ');
      console.log(
        `${row.id.padEnd(widths.id)}  ${configured.padEnd(widths.configured)}  ${row.pricing.padEnd(widths.pricing)}  ${row.privacy.padEnd(widths.privacy)}  ${pc.dim(row.key)}`,
      );
    }
    console.log('');
    console.log(pc.dim('External providers need --allow-network, a key, and --max-cost above their estimate.'));
  });

const assetsCommand = program.command('assets').description('Inspect or generate visual assets');

assetsCommand
  .command('list')
  .description('List assets in .awesome-readme/assets.json')
  .action((_options, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const manifest = readManifest(root);
    if (globals(cmd).json) {
      printJson(manifest);
      return;
    }
    if (manifest.length === 0) {
      console.log(pc.dim('No assets yet. Run awesome-readme init.'));
      return;
    }
    for (const asset of manifest) {
      console.log(`${pc.bold(asset.id)} ${pc.dim(asset.kind)} ${asset.provider} ${pc.dim(`$${asset.costUsd.toFixed(2)}`)} ${asset.path}`);
    }
  });

assetsCommand
  .command('generate <kind>')
  .description('Generate one asset: hero, social, badge, illustration, code, chart, diagram, screenshot, icon')
  .option('--provider <provider>', 'provider id (see awesome-readme providers)')
  .option('--prompt <prompt>', 'prompt or description')
  .option('--url <url>', 'target URL for screenshots')
  .option('--source <source>', 'diagram, chart or code source')
  .option('--style <style>', 'theme or style')
  .option('--meta <key=value>', 'metadata pair (repeatable)', collect, [])
  .option('--confirm', 'confirm the external provider consent card')
  .action(async (kind: string, options: { provider?: string; prompt?: string; url?: string; source?: string; style?: string; meta: string[]; confirm?: boolean }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const meta: Record<string, string> = {};
    for (const pair of options.meta) {
      const index = pair.indexOf('=');
      if (index > 0) meta[pair.slice(0, index)] = pair.slice(index + 1);
    }
    const result = await generateAsset(
      root,
      {
        kind: kind as AssetKind,
        provider: options.provider,
        prompt: options.prompt,
        url: options.url,
        source: options.source,
        style: options.style,
        confirm: options.confirm,
        meta,
      },
      configFor(root, cmd),
    );

    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    if (result.requiresConsent && result.consent) {
      console.log(pc.yellow('Consent required'));
      console.log(`  provider: ${result.consent.provider}`);
      console.log(`  sends: ${result.consent.sends}`);
      console.log(`  destination: ${result.consent.destination}`);
      console.log(`  estimated cost: $${result.consent.estimatedUsd.toFixed(2)}`);
      console.log(`  license: ${result.consent.license}`);
      console.log(`  ${pc.dim(result.consent.note)}`);
      console.log(`  ${pc.dim('re-run with --confirm to proceed')}`);
      return;
    }
    if (result.requiresNetwork) {
      console.log(pc.yellow('Network disabled.'), result.error);
      return;
    }
    if (result.error) console.log(pc.red('Error:'), result.error);
    if (result.fallbackFrom) console.log(pc.yellow('Fallback:'), `used local asset instead of ${result.fallbackFrom}`);
    if (result.asset) console.log(`${pc.green('✔')} ${result.asset.id} → ${result.asset.path}`);
  });

const motionCommand = program
  .command('motion')
  .description('Design and render an animated project demo, then optionally attach it to the README')
  .option('--spec <file>', 'storyboard JSON file')
  .option('--auto', 'build the storyboard from repository facts (default)')
  .option('--format <formats>', 'svg,gif,html', 'svg,gif,html')
  .option('--attach', 'insert the demo into .awesome-readme/readme.json and re-render README.md')
  .option('--template <template>', 'storyboard template: auto | launch | brag', 'auto')
  .option('--poster', 'render a PNG poster from the score scene')
  .option('--open', 'open the HTML player when done')
  .option('--title <title>', 'demo title')
  .option('--theme <theme>', 'palette theme')
  .option('--fps <n>', 'GIF frames per second', '12')
  .option('--duration <seconds>', 'storyboard duration in seconds', '8')
  .option('--width <px>', 'canvas width', '1200')
  .option('--height <px>', 'canvas height', '630')
  .option('--score <n>', 'README score for the storyboard')
  .option('--tests <n>', 'test count for the storyboard')
  .option('--mcp-tools <n>', 'MCP tool count for the storyboard')
  .option('--verify <pass,fail,warn,skip>', 'verify summary for the storyboard')
  .option('--position <n>', 'section position when attaching', '0')
  .option('--force', 'ignore the cached storyboard')
  .option('--dry-run', 'print the storyboard without rendering')
  .action(async (options: {
    spec?: string;
    auto?: boolean;
    format: string;
    attach?: boolean;
    template?: string;
    poster?: boolean;
    open?: boolean;
    title?: string;
    theme?: string;
    fps: string;
    duration: string;
    width: string;
    height: string;
    score?: string;
    tests?: string;
    mcpTools?: string;
    verify?: string;
    position: string;
    force?: boolean;
    dryRun?: boolean;
  }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    let spec: unknown;
    if (options.spec) {
      const raw = readText(path.resolve(root, options.spec));
      if (raw === null) throw new Error(`Spec not found: ${options.spec}`);
      try {
        spec = JSON.parse(raw);
      } catch {
        throw new Error(`Spec is not valid JSON: ${options.spec}`);
      }
    }
    const formats = options.format
      .split(',')
      .map((value) => value.trim())
      .filter((value): value is MotionFormat => value === 'svg' || value === 'gif' || value === 'html' || value === 'poster');
    const common = {
      spec,
      auto: options.auto,
      formats,
      attach: Boolean(options.attach),
      template: options.template,
      poster: Boolean(options.poster),
      title: options.title,
      theme: options.theme as ThemeName | undefined,
      fps: Number(options.fps),
      duration: Number(options.duration),
      width: Number(options.width),
      height: Number(options.height),
      score: options.score !== undefined ? Number(options.score) : undefined,
      testCount: options.tests !== undefined ? Number(options.tests) : undefined,
      mcpTools: options.mcpTools !== undefined ? Number(options.mcpTools) : undefined,
      verify: parseVerify(options.verify),
      position: Number(options.position),
      force: Boolean(options.force),
    };

    if (options.dryRun) {
      const planned = planMotionDemo(root, common);
      if (globals(cmd).json) {
        printJson(planned);
      } else {
        console.log(JSON.stringify(planned, null, 2));
      }
      return;
    }

    const result = await makeMotionDemo(root, common);
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    const target = result.gifPath ?? result.svgPath ?? result.htmlPath;
    console.log(`${pc.green('✔')} Motion demo: ${pc.cyan(path.relative(process.cwd(), target))}${result.cached ? pc.dim(' (cached)') : ''}`);
    console.log(`  ${pc.dim('spec:')} ${path.relative(process.cwd(), result.specPath)}   ${pc.dim('player:')} ${path.relative(process.cwd(), result.htmlPath)}`);
    console.log(`  ${pc.dim('formats:')} ${result.formats.join(', ')}${result.gifFrames ? pc.dim(` · ${result.gifFrames} GIF frames`) : ''}`);
    if (result.posterPath) console.log(`  ${pc.dim('poster:')} ${path.relative(process.cwd(), result.posterPath)}`);
    if (result.warning) console.log(`${pc.yellow('Note:')} ${result.warning}`);
    if (result.readme) console.log(`${pc.green('✔')} Attached to ${pc.cyan(path.relative(process.cwd(), result.readme))}`);
    if (options.open) openFile(result.htmlPath);
  });

motionCommand
  .command('templates')
  .description('List storyboard templates')
  .action((_options: unknown, cmd: Command) => {
    const templates = listMotionTemplates();
    if (globals(cmd).json) {
      printJson(templates);
      return;
    }
    for (const template of templates) console.log(`${pc.cyan(template.id.padEnd(8))} ${template.label} — ${template.description}`);
  });

motionCommand
  .command('validate')
  .description('Validate a storyboard JSON file')
  .option('--spec <file>', 'storyboard JSON file')
  .action((options: { spec?: string }, cmd: Command) => {
    if (!options.spec) throw new Error('Pass --spec <file>.');
    const root = resolveRoot(undefined, cmd);
    const raw = readText(path.resolve(root, options.spec));
    if (raw === null) throw new Error(`Spec not found: ${options.spec}`);
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      throw new Error(`Spec is not valid JSON: ${options.spec}`);
    }
    const result = validateMotionDemo(input);
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    if (result.ok) {
      console.log(`${pc.green('✔')} Storyboard is valid${result.spec ? ` · ${result.spec.scenes.length} scenes · ${result.spec.duration.toFixed(1)}s` : ''}`);
    } else {
      console.log(`${pc.red('✖')} Storyboard is invalid`);
      for (const error of result.errors) console.log(`  ${error}`);
      process.exitCode = 1;
    }
  });

motionCommand
  .command('detach')
  .description('Remove the motion demo section from the README')
  .action((_options: unknown, cmd: Command) => {
    const result = detachMotionDemo(resolveRoot(undefined, cmd));
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    console.log(result.removed ? `${pc.green('✔')} Removed the motion demo section` : `${pc.yellow('Note:')} No motion demo section found`);
  });

motionCommand
  .command('poster')
  .description('Render a PNG poster from a storyboard')
  .option('--spec <file>', 'storyboard JSON file')
  .option('--template <template>', 'storyboard template: auto | launch | brag', 'auto')
  .option('--time <seconds>', 'timeline position for the poster')
  .action(async (options: { spec?: string; template?: string; time?: string }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    let spec: unknown;
    if (options.spec) {
      const raw = readText(path.resolve(root, options.spec));
      if (raw === null) throw new Error(`Spec not found: ${options.spec}`);
      spec = JSON.parse(raw);
    }
    const result = await makeMotionDemo(root, {
      spec,
      template: options.template,
      formats: ['html', 'poster'],
      posterTime: options.time !== undefined ? Number(options.time) : undefined,
      force: true,
    });
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    console.log(result.posterPath ? `${pc.green('✔')} Poster: ${pc.cyan(path.relative(process.cwd(), result.posterPath))}` : `${pc.yellow('Note:')} Chromium is not available`);
  });

program
  .command('doctor')
  .description('Diagnose README, docs, commands, tests, CI, package and motion readiness')
  .option('--check-links', 'also check external links')
  .option('--fix', 'apply safe fixes: README, docs, changelog, llms, AGENTS.md, CI and motion')
  .action(async (options: { checkLinks?: boolean; fix?: boolean }, cmd: Command) => {
    const result = await doctorProject(resolveRoot(undefined, cmd), { checkLinks: Boolean(options.checkLinks), fix: Boolean(options.fix) });
    if (globals(cmd).json) {
      printJson(result);
    } else {
      for (const check of result.checks) {
        const mark = check.status === 'pass' ? pc.green('✔') : check.status === 'warn' ? pc.yellow('!') : pc.red('✖');
        console.log(`${mark} ${check.label.padEnd(20)} ${pc.dim(check.detail)}`);
      }
      if (result.written?.length) {
        console.log(`\n${pc.green('✔')} Wrote ${result.written.join(', ')}`);
      }
      if (result.fixes.length > 0) {
        console.log(`\n${pc.bold('Fixes')}`);
        for (const fix of result.fixes) console.log(`  - ${fix}`);
      }
    }
    if (!result.ok) process.exitCode = 1;
  });

program
  .command('changelog')
  .description('Generate release notes from conventional commits')
  .option('--since <ref>', 'git range start', 'HEAD~30')
  .option('--write', 'write CHANGELOG.md')
  .action((options: { since?: string; write?: boolean }, cmd: Command) => {
    const result = generateChangelog(resolveRoot(undefined, cmd), {
      since: options.since,
      write: Boolean(options.write),
    });
    if (globals(cmd).json) {
      printJson(result);
    } else {
      process.stdout.write(result.markdown + '\n');
      if (result.path) console.log(`${pc.green('✔')} Wrote ${path.relative(process.cwd(), result.path)}`);
    }
  });

program
  .command('llms')
  .description('Generate llms.txt and llms-full.txt for AI agents')
  .option('--write', 'write llms.txt and llms-full.txt')
  .action((options: { write?: boolean }, cmd: Command) => {
    const result = generateLlms(resolveRoot(undefined, cmd), { write: Boolean(options.write) });
    if (globals(cmd).json) printJson(result);
    else if (result.indexPath) console.log(`${pc.green('✔')} Wrote ${path.relative(process.cwd(), result.indexPath)} and llms-full.txt`);
    else process.stdout.write(result.index + '\n');
  });

program
  .command('context')
  .description('Generate AGENTS.md from repository facts')
  .option('--write', 'write AGENTS.md')
  .action((options: { write?: boolean }, cmd: Command) => {
    const result = generateAgentContext(resolveRoot(undefined, cmd), { write: Boolean(options.write) });
    if (globals(cmd).json) printJson(result);
    else if (result.path) console.log(`${pc.green('✔')} Wrote ${path.relative(process.cwd(), result.path)}`);
    else process.stdout.write(result.markdown + '\n');
  });

program
  .command('ci')
  .description('Generate a GitHub Actions docs workflow')
  .option('--write', 'write .github/workflows/docs.yml')
  .action((options: { write?: boolean }, cmd: Command) => {
    const result = generateDocsWorkflow(resolveRoot(undefined, cmd), { write: Boolean(options.write) });
    if (globals(cmd).json) printJson(result);
    else if (result.path) console.log(`${pc.green('✔')} Wrote ${path.relative(process.cwd(), result.path)}`);
    else process.stdout.write(result.yaml + '\n');
  });

program
  .command('docs')
  .description('Scaffold a docs folder (index, quickstart, configuration, api, contributing)')
  .option('--framework <framework>', 'plain | mintlify | starlight | fumadocs', 'plain')
  .option('--force', 'overwrite existing files')
  .action((options: { framework?: string; force?: boolean }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = scaffoldDocs(root, scanRepo(root), {
      framework: (options.framework ?? 'plain') as DocsFramework,
      force: options.force,
    });
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    console.log(`${pc.green('✔')} docs written: ${result.files.length}${result.skipped.length ? pc.dim(` · skipped ${result.skipped.length}`) : ''}`);
    for (const file of result.files) console.log(`  ${file}`);
  });

program
  .command('stale')
  .description('List docs affected by a git diff')
  .option('--since <ref>', 'git reference to compare against', 'HEAD~1')
  .action((options: { since?: string }, cmd: Command) => {
    const root = resolveRoot(undefined, cmd);
    const result = staleDocs(root, options.since ?? 'HEAD~1');
    if (globals(cmd).json) {
      printJson(result);
      return;
    }
    if (result.docs.length === 0) {
      console.log(pc.dim('No documentation files changed.'));
      return;
    }
    for (const file of result.docs) console.log(`${pc.yellow('•')} ${file}`);
  });

program
  .command('draft')
  .description('Draft a README section with a fact-grounded AI provider. Network is off by default.')
  .option('--provider <provider>', 'pollinations | openrouter | gemini', 'pollinations')
  .option('--section <section>', 'section to draft')
  .option('--write', 'write .awesome-readme/draft.md')
  .option('--apply', 'back up README.md and replace it with the draft')
  .option('--max-chars <n>', 'maximum output characters', '8000')
  .action(async (options, cmd) => {
    const root = resolveRoot(undefined, cmd);
    const config = configFor(root, cmd);
    try {
      const profile = scanRepo(root);
      const readme = readText(path.join(root, 'README.md')) ?? '';
      const result = await draftReadme(profile, readme, {
        provider: options.provider as AiProvider,
        section: options.section,
        allowNetwork: config.allowNetwork,
        maxCostUsd: config.maxCostUsd,
        maxChars: Number(options.maxChars),
      });
      if (globals(cmd).json) {
        printJson(result);
      } else {
        console.log(pc.dim(`provider: ${result.provider}`));
        console.log(result.text);
      }
      if (options.write) {
        const file = path.join(root, '.awesome-readme', 'draft.md');
        writeText(file, result.text + '\n');
        console.log(pc.green(`✔ wrote ${path.relative(process.cwd(), file)}`));
      }
      if (options.apply) {
        const backup = path.join(root, '.awesome-readme', 'README.backup.md');
        writeText(backup, readme);
        writeText(path.join(root, 'README.md'), result.text + '\n');
        console.log(pc.green(`✔ applied draft; backup at ${path.relative(process.cwd(), backup)}`));
      }
    } catch (error) {
      console.error(pc.red(error instanceof Error ? error.message : String(error)));
      process.exitCode = 1;
    }
  });

await program.parseAsync(process.argv).catch((error: unknown) => {
  console.error(pc.red('Error:'), error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
