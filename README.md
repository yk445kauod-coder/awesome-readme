<h1 align="center">Docsmith</h1>

<p align="center"><img src="docs/assets/demo.gif" alt="Docsmith — READMEs your coding agent can trust." width="1000"></p>

<p align="center"><sub>Illustrative terminal demo; the commands and numbers are real.</sub></p>

<p align="center"><strong>READMEs your coding agent can trust.</strong></p>

<p align="center">
  <img src="https://img.shields.io/github/actions/workflow/status/yk445kauod-coder/docsmith/ci.yml.svg?label=CI&branch=main" alt="CI passing">
  <img src=".docsmith/assets/badge-license.svg" alt="MIT license">
  <img src=".docsmith/assets/badge-node.svg" alt="Node >=20">
  <img src=".docsmith/assets/badge-score.svg" alt="README score 100/100">
  <img src=".docsmith/assets/badge-mcp.svg" alt="13 MCP tools">
</p>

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
- 13 MCP tools for Claude Code, Cursor, Codex and OpenHands.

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

Docsmith is local-first. `init`, `verify` and `score` make no network calls by default. External asset providers are opt-in and require `DOCSMITH_ALLOW_NETWORK=1`, provider keys where required (v1 implements `OPENAI_API_KEY` and `SCREENSHOTONE_ACCESS_KEY`; `REPLICATE_API_TOKEN`, `FAL_KEY` and `STABILITY_API_KEY` are declared for future providers), `--confirm` and a cost cap. Set `DOCSMITH_ROOT` to point MCP at another repository.

## Docs

- [Quickstart](docs/quickstart.md)
- [Configuration](docs/configuration.md)
- [Providers](docs/providers.md)
- [API](docs/api.md)

## MCP tools

<details>
<summary>All 13 tools</summary>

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

</details>

## Contributing

Open an issue before a large change. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the pull request checklist.

## License

MIT. Use it in commercial and open-source projects.

---

<p align="center"><a href="https://github.com/yk445kauod-coder/docsmith">github.com/yk445kauod-coder/docsmith</a></p>

<sub>README generated and verified with Docsmith.</sub>
