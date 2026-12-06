<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".docsmith/assets/hero-dark.svg">
    <img src=".docsmith/assets/hero-light.svg" alt="Docsmith — A documentation workbench for coding agents. Beautiful, verifiable READMEs and docs." width="1200">
  </picture>
</h1>

<p align="center"><strong>A documentation workbench for coding agents. Beautiful, verifiable READMEs and docs.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/%40egytronic%2Fdocsmith"><img src="https://img.shields.io/npm/v/%40egytronic%2Fdocsmith.svg?label=npm&color=2563eb" alt="npm version 0.1.0"></a>
  <img src=".docsmith/assets/badge-license.svg" alt="MIT license">
  <img src=".docsmith/assets/badge-language.svg" alt="Written in TypeScript">
  <img src="https://img.shields.io/github/actions/workflow/status/yk445kauod-coder/docsmith/ci.yml.svg?label=CI&branch=main" alt="CI status">
  <img src=".docsmith/assets/badge-node.svg" alt="Node >=20">
</p>

## Why Docsmith

Your README is the first thing a developer reads and the first thing a coding agent reads. Docsmith scans the repository, writes the README from facts, and verifies every command before it ships. It runs locally, exposes the whole pipeline as MCP tools, and never invents a metric.

## Features

| Feature | Details |
| --- | --- |
| Five themes | minimal, bold, terminal, editorial and playful, with light and dark heroes. |
| 13 MCP tools | scan, plan, render, preview, verify, score, stale docs and asset generation. |
| Local-first assets | Hero, social card, badges and code cards are deterministic SVGs. No network by default. |
| External providers | Six providers behind network consent, an explicit confirmation, a cost cap and a cache. |
| Docs scaffold | index, quickstart, configuration, api, contributing and nav config for Mintlify, Starlight and Fumadocs. |
| Verifier | Checks commands, paths, images, versions, env vars and claims before a README ships. |
| Tests included | 9 test files. |
| MIT licensed | Permissive license; use it in commercial and open-source projects. |
| Node >=20 | Supported runtime. |

## Preview

The README Docsmith writes for this repository, rendered from `.docsmith/readme.json`.

![Preview](docs/assets/preview.png)

## Install from npm

```bash
npx -y -p @egytronic/docsmith docsmith --help
```

## From source

```bash
git clone https://github.com/yk445kauod-coder/docsmith.git
cd docsmith
npm install
npm run build
node dist/cli.js --help
```

## Quick start

```ts
import { buildReadme } from '@egytronic/docsmith';

const result = buildReadme(process.cwd(), { write: true });
console.log(result.markdown);
```

## Usage

```bash
npx -y -p @egytronic/docsmith docsmith init
npx -y -p @egytronic/docsmith docsmith verify --ci
npx -y -p @egytronic/docsmith docsmith preview
```

## Connect to your agent

```bash
claude mcp add docsmith -- npx -y -p @egytronic/docsmith docsmith-mcp
```

## Try the sample

```bash
npm run demo
```

## CLI

```bash
docsmith --help
docsmith-mcp --help
```

## MCP tools

| Tool | What it does |
| --- | --- |
| `scan_repo` | Manifests, scripts, entry points, env vars, CI, tests, docs and images. |
| `plan_readme` | Theme, narrative, sections, badges and asset list from facts. |
| `render_readme` | README.md plus the local SVG hero, social card and badges. |
| `preview_readme` | GitHub-like `.docsmith/preview.html`. |
| `make_hero` | 1200×320 hero banner. |
| `make_social_preview` | 1280×640 social card. |
| `make_badges` | Self-contained SVG badges. |
| `list_providers` | Keys, privacy, pricing and cost estimates. |
| `generate_asset` | Hero, social, badge, illustration, code, chart, diagram, screenshot or icon. |
| `verify_docs` | Commands, paths, images, versions, badges and claims. |
| `score_readme` | 0–100 score with concrete fixes. |
| `stale_docs` | Docs affected by a git diff. |
| `write_docs` | docs/index, quickstart, configuration, api, contributing and nav config. |

## Scripts

| Script | Command |
| --- | --- |
| `build` | `tsc -p tsconfig.json` |
| `dev` | `tsx src/cli.ts` |
| `prepublishOnly` | `npm run build && npm test` |
| `test` | `tsx --test tests/*.test.ts` |
| `typecheck` | `tsc -p tsconfig.json --noEmit` |
| `demo` | `npm run build && node dist/cli.js init examples/sample && node dist/cli.js --root examples/sample verify` |

## Configuration

| Variable | Used in |
| --- | --- |
| `DOCSMITH_ALLOW_NETWORK` | `src/assets/providers.ts` |
| `DOCSMITH_ROOT` | `src/mcp.ts` |

## Safety

Local by default. The hero, social card, badges, code cards and charts are generated on this machine. External asset providers need `--allow-network`, an explicit `--confirm`, a provider key and a cost cap; the consent card says exactly what would leave the machine and what it costs. No repository files are sent unless they are part of the request.

## Documentation

- [`docs/api.md`](docs/api.md)
- [`docs/configuration.md`](docs/configuration.md)
- [`docs/providers.md`](docs/providers.md)
- [`docs/contributing.md`](docs/contributing.md)
- [`docs/index.md`](docs/index.md)
- [`docs/quickstart.md`](docs/quickstart.md)
- [`docs/README.md`](docs/README.md)

## Development

```bash
npm install
npm run build
npm test
```

## Contributing

Contributions are welcome. Open an issue before a large change. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the pull request checklist.

## License

Released under the MIT license.

---

<p align="center"><a href="https://github.com/yk445kauod-coder/docsmith">github.com/yk445kauod-coder/docsmith</a></p>

<sub>README generated and verified with Docsmith.</sub>
