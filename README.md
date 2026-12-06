<h1 align="center">Docsmith</h1>

<p align="center"><img src="docs/assets/demo.gif" alt="Docsmith — READMEs your coding agent can trust." width="1000"></p>

<p align="center"><sub>Illustrative terminal demo; the commands and numbers are real.</sub></p>

<p align="center"><strong>READMEs your coding agent can trust.</strong></p>

<p align="center">
  <img src="https://img.shields.io/github/actions/workflow/status/yk445kauod-coder/docsmith/ci.yml?style=for-the-badge&label=CI&branch=main" alt="CI passing">
  <img src="https://img.shields.io/github/v/release/yk445kauod-coder/docsmith?style=for-the-badge&label=release&color=0ea5e9" alt="Release v0.1.0">
  <img src="https://img.shields.io/badge/tests-47%20passing-2ea043?style=for-the-badge&logo=githubactions&logoColor=white" alt="47 tests passing">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7">
  <img src="https://img.shields.io/badge/license-MIT-a3e635?style=for-the-badge" alt="MIT license">
  <img src="https://img.shields.io/badge/node-%3E%3D20-22d3ee?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node >=20">
  <img src="https://img.shields.io/badge/README%20score-100%2F100-f472b6?style=for-the-badge" alt="README score 100/100">
  <img src="https://img.shields.io/badge/MCP-16%20tools-8b5cf6?style=for-the-badge" alt="16 MCP tools">
  <img src="https://img.shields.io/badge/PRs-welcome-fbbf24?style=for-the-badge" alt="PRs welcome">
</p>

## Motion demo

<p align="center"><img src=".docsmith/assets/motion-demo.gif" alt="Docsmith motion demo" width="1000"></p>

<p align="center"><sub>Generated with docsmith motion — a storyboard from repository facts.</sub></p>

## Motion

<p align="center"><img src="https://capsule-render.vercel.app/api?type=waving&color=0:05070d,45:0b1220,100:111827&height=200&section=header&text=Docsmith&fontSize=56&fontColor=a3e635&animation=fadeIn&desc=READMEs%20your%20coding%20agent%20can%20trust&descAlignY=70&descSize=16" alt="Docsmith animated wave header" width="100%"></p>

<p align="center"><img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=20&duration=2800&pause=700&color=A3E635&center=true&vCenter=true&width=900&lines=Scan+a+repo.;Write+the+README+from+facts.;Verify+the+commands+it+can.;Score+it+0-100.;Ship+docs+your+agent+can+trust." alt="Typing SVG"></p>

<p align="center"><img src="docs/assets/hero-animated.svg" alt="Docsmith animated hero" width="900"></p>

<p align="center"><sub>Motion: the terminal demo, the wave header, the typing line and the animated hero. Reduced motion turns the loops off.</sub></p>

## Screenshots

<p align="center"><img src="docs/assets/design-board.png" alt="Docsmith design system" width="1000"></p>

<p align="center"><sub>Design system: palette, type, motion and the real terminal output.</sub></p>

<p align="center"><img src="docs/assets/preview.png" alt="Docsmith preview" width="820"></p>

<p align="center"><sub>Preview, rendered from this repository.</sub></p>

<p align="center"><img src="docs/assets/terminal.png" alt="Docsmith CLI" width="520"></p>

<p align="center"><sub>The real CLI: init, verify, score.</sub></p>

<p align="center"><img src="docs/assets/github.gif" alt="Docsmith on GitHub" width="900"></p>

<p align="center"><sub>Repository page, captured by thum.io.</sub></p>

## Design system

![Docsmith palette](docs/assets/palette.svg)

| Token | Hex | Role |
| --- | --- | --- |
| ink | `#05070D` | canvas |
| panel | `#0B1220` | surfaces and terminal chrome |
| line | `#1F2937` | borders and rules |
| text | `#E5E7EB` | body copy |
| muted | `#94A3B8` | secondary copy |
| lime | `#A3E635` | action and success |
| cyan | `#22D3EE` | signal and links |
| pink | `#F472B6` | score and highlights |

**Type** · Display 76/0.98 · Heading 34/1.1 · Body 16/1.6 · Mono 13/1.8.

**Motion** · press 120ms · hover 220ms · reveal 600ms · typing 2.8s loop; `prefers-reduced-motion` turns loops off.

**External services** · shields.io badges, readme-typing-svg, capsule-render and thum.io screenshots. OpenAI and ScreenshotOne asset providers are opt-in with keys, `--confirm`, a cost cap and caching.

Full system: [docs/design.md](docs/design.md).

## Why Docsmith

Coding agents ship code faster than docs. READMEs go stale, commands break, images 404, and claims drift. The first thing a developer reads is often the last thing anyone checked.

## How it works

| Scan | Plan | Verify |
| --- | --- | --- |
| `package.json`, scripts, bins, env vars, tests, CI and images | theme, sections, badges, hero and social card | commands, paths, images, package version, env vars and zero-dependency claims |

## What you get

- A README that matches the repository, not the last draft.
- A social card and badges; a hero when no demo image is present. No network by default.
- A 0–100 score with concrete fixes.
- Docs for Mintlify, Starlight or Fumadocs.
- 16 MCP tools for Claude Code, Cursor, Codex and OpenHands.

## Install

`npm install` builds the package. Run `npm link` if you want the shorter `docsmith` and `docsmith-mcp` commands.

```bash
git clone https://github.com/yk445kauod-coder/docsmith.git
cd docsmith
npm install
npm run build
node dist/cli.js --help
# optional: npm link
```

## Quick start

```bash
# from the repo root
node dist/cli.js init
node dist/cli.js verify
node dist/cli.js score

# after npm link
docsmith init
docsmith verify
docsmith score
```

## Connect to your agent

Claude Code example. Any MCP client works.

```bash
claude mcp add docsmith -- node "$PWD/dist/mcp.js"
# after npm link: claude mcp add docsmith -- docsmith-mcp
```

## What gets verified

- Commands in fenced blocks: they must be known package scripts, bins or tools; commands that cannot be checked locally are reported as skipped.
- Paths and images: local references must resolve.
- Package version and license.
- Zero-dependency claims.
- Environment variables used in the source must appear in the README.
- The score is Docsmith's local rubric, not an external audit.

## Safety

Docsmith is local-first. `init`, `verify` and `score` make no network calls by default. External asset providers are opt-in and require `DOCSMITH_ALLOW_NETWORK=1`, provider keys where required (v1 implements `OPENAI_API_KEY` and `SCREENSHOTONE_ACCESS_KEY`; `REPLICATE_API_TOKEN`, `FAL_KEY` and `STABILITY_API_KEY` are declared for future providers), `--confirm` and a cost cap. Set `DOCSMITH_ROOT` to point MCP at another repository. Set `CHROME_PATH` or `CHROMIUM_PATH` to use a non-default Chromium for GIF motion demos.

## Docs

- [Quickstart](docs/quickstart.md)
- [Configuration](docs/configuration.md)
- [Providers](docs/providers.md)
- [API](docs/api.md)
- [Design](docs/design.md)
- [Motion](docs/motion.md)

## MCP tools

<details>
<summary>All 16 tools</summary>

| Tool | What it does |
| --- | --- |
| `scan_repo` | Manifests, scripts, entry points, env vars, CI, tests, docs and images. |
| `plan_readme` | Theme, narrative, sections, badges and asset list from facts. |
| `render_readme` | README.md plus the local SVG hero, social card and badges. |
| `preview_readme` | GitHub-like local preview page. |
| `make_hero` | 1200×320 hero banner. |
| `make_social_preview` | 1280×640 social card. |
| `make_badges` | Self-contained SVG badges. |
| `list_providers` | Keys, privacy, pricing and cost estimates. |
| `generate_asset` | Hero, social, badge, illustration, code, chart, diagram, screenshot or icon. |
| `verify_docs` | Commands, paths, images, versions, badges and claims. |
| `score_readme` | 0–100 score with concrete fixes. |
| `stale_docs` | Docs affected by a git diff. |
| `write_docs` | docs/index, quickstart, configuration, api, contributing and nav config. |
| `plan_motion_demo` | Storyboard from repo facts: title, terminal, stats, cards, score. |
| `make_motion_demo` | Render an animated SVG, HTML player and GIF, optionally attach. |
| `attach_motion_demo` | Insert the demo into README.md and re-render. |

</details>

## Contributing

Open an issue before a large change. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the pull request checklist.

## License

MIT. Use it in commercial and open-source projects.

---

<p align="center"><a href="https://github.com/yk445kauod-coder/docsmith">github.com/yk445kauod-coder/docsmith</a></p>

<sub>README generated and verified with Docsmith.</sub>
