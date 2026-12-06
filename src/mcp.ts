#!/usr/bin/env node
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { version } from './index.js';
import { loadConfig } from './core/config.js';
import { scanRepo } from './core/profile.js';
import { planReadme, type PlanOptions } from './core/plan.js';
import { buildReadme, previewProject, scoreProject, staleDocs, verifyProject } from './core/pipeline.js';
import { generateAsset, listProviders } from './assets/providers.js';
import { scaffoldDocs, type DocsFramework } from './docs/scaffold.js';
import type { AssetKind, ThemeName } from './core/types.js';

const server = new McpServer({ name: 'docsmith', version });

function rootOf(root: string | undefined): string {
  return path.resolve(root ?? process.env.DOCSMITH_ROOT ?? process.cwd());
}

function text(value: unknown, isError = false) {
  return {
    content: [
      {
        type: 'text' as const,
        text: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
      },
    ],
    ...(isError ? { isError: true } : {}),
  };
}

function fail(error: unknown) {
  return text(`Error: ${error instanceof Error ? error.message : String(error)}`, true);
}

server.registerTool(
  'scan_repo',
  {
    title: 'Scan repository',
    description:
      'Read manifests, scripts, entry points, environment variables, CI, tests, docs and images. Returns a factual RepoProfile that later tools use. No network calls.',
    inputSchema: { root: z.string().optional() },
  },
  async ({ root }) => {
    try {
      return text(scanRepo(rootOf(root)));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'plan_readme',
  {
    title: 'Plan README',
    description:
      'Choose a theme, narrative, sections, badges and asset list for the repository. Never invents sections whose facts are missing.',
    inputSchema: {
      root: z.string().optional(),
      theme: z.enum(['minimal', 'bold', 'terminal', 'editorial', 'playful']).optional(),
      audience: z.string().optional(),
      tagline: z.string().optional(),
    },
  },
  async ({ root, theme, audience, tagline }) => {
    try {
      const profile = scanRepo(rootOf(root));
      const options: PlanOptions = { theme: theme as ThemeName | undefined, audience, tagline };
      return text(planReadme(profile, options));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'render_readme',
  {
    title: 'Render README',
    description:
      'Render README.md from .docsmith/readme.json (or a fresh plan), generate the local SVG hero, social card and badges, and write .docsmith/. Pass write=false to preview without touching files.',
    inputSchema: {
      root: z.string().optional(),
      theme: z.enum(['minimal', 'bold', 'terminal', 'editorial', 'playful']).optional(),
      write: z.boolean().optional(),
    },
  },
  async ({ root, theme, write }) => {
    try {
      const resolved = rootOf(root);
      const result = buildReadme(resolved, {
        config: loadConfig(resolved),
        theme: theme as ThemeName | undefined,
        write: write !== false,
      });
      return text({
        readme: result.readmePath,
        name: result.plan.name,
        theme: result.plan.theme,
        sections: result.plan.sections.map((section) => section.id),
        assets: result.assets,
      });
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'preview_readme',
  {
    title: 'Preview README',
    description: 'Write .docsmith/preview.html that approximates GitHub rendering, and return its path.',
    inputSchema: { root: z.string().optional() },
  },
  async ({ root }) => {
    try {
      return text(previewProject(rootOf(root)));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'make_hero',
  {
    title: 'Make hero image',
    description:
      'Generate a hero banner as a local SVG by default. An external image provider can be requested, but it requires consent, a key, --allow-network and a cost cap.',
    inputSchema: {
      root: z.string().optional(),
      theme: z.enum(['minimal', 'bold', 'terminal', 'editorial', 'playful']).optional(),
      name: z.string().optional(),
      tagline: z.string().optional(),
      version: z.string().optional(),
      repoUrl: z.string().optional(),
      command: z.string().optional(),
      provider: z.string().optional(),
      confirm: z.boolean().optional(),
    },
  },
  async ({ root, theme, name, tagline, version: assetVersion, repoUrl, command, provider, confirm }) => {
    try {
      const resolved = rootOf(root);
      return text(
        await generateAsset(
          resolved,
          {
            kind: 'hero',
            style: theme,
            provider,
            confirm,
            meta: {
              ...(name ? { name } : {}),
              ...(tagline ? { tagline } : {}),
              ...(assetVersion ? { version: assetVersion } : {}),
              ...(repoUrl ? { repoUrl } : {}),
              ...(command ? { command } : {}),
            },
          },
          loadConfig(resolved),
        ),
      );
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'make_social_preview',
  {
    title: 'Make social preview',
    description: 'Generate a 1280×640 social preview card as a local SVG.',
    inputSchema: {
      root: z.string().optional(),
      theme: z.enum(['minimal', 'bold', 'terminal', 'editorial', 'playful']).optional(),
      name: z.string().optional(),
      tagline: z.string().optional(),
      version: z.string().optional(),
      license: z.string().optional(),
      language: z.string().optional(),
      repoUrl: z.string().optional(),
      provider: z.string().optional(),
      confirm: z.boolean().optional(),
    },
  },
  async ({ root, theme, name, tagline, version: assetVersion, license, language, repoUrl, provider, confirm }) => {
    try {
      const resolved = rootOf(root);
      return text(
        await generateAsset(
          resolved,
          {
            kind: 'social',
            style: theme,
            provider,
            confirm,
            meta: {
              ...(name ? { name } : {}),
              ...(tagline ? { tagline } : {}),
              ...(assetVersion ? { version: assetVersion } : {}),
              ...(license ? { license } : {}),
              ...(language ? { language } : {}),
              ...(repoUrl ? { repoUrl } : {}),
            },
          },
          loadConfig(resolved),
        ),
      );
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'make_badges',
  {
    title: 'Make badge',
    description: 'Generate a self-contained SVG badge (or a Shields.io URL if the shields provider is requested).',
    inputSchema: {
      root: z.string().optional(),
      label: z.string(),
      value: z.string(),
      color: z.string().optional(),
      style: z.enum(['flat', 'flat-square', 'for-the-badge', 'plastic']).optional(),
      provider: z.string().optional(),
      confirm: z.boolean().optional(),
    },
  },
  async ({ root, label, value, color, style, provider, confirm }) => {
    try {
      const resolved = rootOf(root);
      return text(
        await generateAsset(
          resolved,
          {
            kind: 'badge',
            provider,
            confirm,
            meta: { label, value, ...(color ? { color } : {}), ...(style ? { style } : {}) },
          },
          loadConfig(resolved),
        ),
      );
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'list_providers',
  {
    title: 'List asset providers',
    description:
      'List local and external asset providers with their key, privacy, pricing, cost estimate and whether they are configured. Use this before calling generate_asset.',
    inputSchema: { root: z.string().optional() },
  },
  async ({ root }) => {
    try {
      return text(listProviders(loadConfig(rootOf(root))));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'generate_asset',
  {
    title: 'Generate asset',
    description:
      'Generate a hero, social card, badge, illustration, code card, chart, diagram, screenshot or icon. Local providers are free and offline. External providers return a consent card first; call again with confirm=true after the human approves.',
    inputSchema: {
      root: z.string().optional(),
      kind: z.enum(['hero', 'social', 'badge', 'screenshot', 'diagram', 'code', 'icon', 'chart', 'illustration']),
      prompt: z.string().optional(),
      url: z.string().optional(),
      source: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      style: z.string().optional(),
      provider: z.string().optional(),
      confirm: z.boolean().optional(),
      meta: z.record(z.string()).optional(),
    },
  },
  async ({ root, kind, prompt, url, source, width, height, style, provider, confirm, meta }) => {
    try {
      const resolved = rootOf(root);
      return text(
        await generateAsset(
          resolved,
          { kind: kind as AssetKind, prompt, url, source, width, height, style, provider, confirm, meta },
          loadConfig(resolved),
        ),
      );
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'verify_docs',
  {
    title: 'Verify docs',
    description:
      'Check every fenced command, path, image, version, badge and claim in README and docs against the repository. Returns pass/fail/warn/skip checks. Link checking is opt-in.',
    inputSchema: {
      root: z.string().optional(),
      network: z.boolean().optional(),
    },
  },
  async ({ root, network }) => {
    try {
      const resolved = rootOf(root);
      return text(await verifyProject(resolved, { config: loadConfig(resolved), network }));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'score_readme',
  {
    title: 'Score README',
    description: 'Score the existing README from 0 to 100 and list concrete fixes.',
    inputSchema: { root: z.string().optional() },
  },
  async ({ root }) => {
    try {
      return text(scoreProject(rootOf(root)));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'stale_docs',
  {
    title: 'Find stale docs',
    description: 'List documentation files affected by a git diff since the given ref (default HEAD~1).',
    inputSchema: { root: z.string().optional(), since: z.string().optional() },
  },
  async ({ root, since }) => {
    try {
      return text(staleDocs(rootOf(root), since ?? 'HEAD~1'));
    } catch (error) {
      return fail(error);
    }
  },
);

server.registerTool(
  'write_docs',
  {
    title: 'Write docs site',
    description:
      'Scaffold docs/index.md, quickstart.md, configuration.md, api.md and contributing.md, plus a nav config for plain Markdown, Mintlify, Starlight or Fumadocs.',
    inputSchema: {
      root: z.string().optional(),
      framework: z.enum(['plain', 'mintlify', 'starlight', 'fumadocs']).optional(),
      force: z.boolean().optional(),
    },
  },
  async ({ root, framework, force }) => {
    try {
      const resolved = rootOf(root);
      const profile = scanRepo(resolved);
      return text(scaffoldDocs(resolved, profile, { framework: (framework ?? 'plain') as DocsFramework, force }));
    } catch (error) {
      return fail(error);
    }
  },
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error('docsmith-mcp failed:', error);
  process.exit(1);
});
