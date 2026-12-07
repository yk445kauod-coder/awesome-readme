---
title: "Awesome README"
description: "READMEs your coding agent can trust. Scan a repo, write the README from facts, and verify the commands it can before they ship."
---

# Awesome README

READMEs your coding agent can trust. Scan a repo, write the README from facts, and verify the commands it can before they ship.

## Why Awesome README

Coding agents ship code faster than docs. READMEs go stale, commands break, images 404, and claims drift. The first thing a developer reads is often the last thing anyone checked. Awesome README scans the repository, writes the README from facts, and verifies the commands it can before they ship.

## Highlights

- Local-first: hero, social card and badges without network.
- Verifier: commands, paths, images, versions, env vars and claims.
- 16 MCP tools for Claude Code, Cursor, Codex and OpenHands.
- Docs for Mintlify, Starlight and Fumadocs.

## How it works

| Step | What it does |
| --- | --- |
| Scan | Reads `package.json`, scripts, bins, env vars, tests, CI and images. |
| Plan | Chooses the theme, sections, badges, hero and social card. |
| Verify | Checks commands, paths, images, package version, env vars and zero-dependency claims. |

The render step writes `README.md` and `.awesome-readme/assets`; commit both.

## What gets verified

- Commands in fenced blocks: they must be known package scripts, bins or tools; commands that cannot be checked locally are reported as skipped.
- Paths and images: local references must resolve.
- Package version and license.
- Zero-dependency claims.
- Environment variables used in the source must appear in the README.
- The score is Awesome README's local rubric, not an external audit.

## Safety

Awesome README is local-first. `init`, `verify` and `score` make no network calls by default. External asset providers are opt-in and require `AWESOME_README_ALLOW_NETWORK=1`, provider keys where required (v1 implements `OPENAI_API_KEY` and `SCREENSHOTONE_ACCESS_KEY`; `REPLICATE_API_TOKEN`, `FAL_KEY` and `STABILITY_API_KEY` are declared for future providers), `--confirm` and a cost cap. Set `AWESOME_README_ROOT` to point MCP at another repository.

## MCP tools

| Tool | What it does |
| --- | --- |
| `scan_repo` | Manifests, scripts, entry points, env vars, CI, tests, docs and images. |
| `plan_readme` | Theme, narrative, sections, badges and asset list from facts. |
| `render_readme` | README.md plus the local SVG social card and badges. |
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

## Install

```bash
git clone https://github.com/yk445kauod-coder/awesome-readme.git
cd awesome-readme
npm install
npm run build
node dist/cli.js --help
# optional: npm link
```

The docs use `awesome-readme` for brevity. If you did not run `npm link`, replace it with `node dist/cli.js`.

## Next steps

- [Quick start](./quickstart.md)
- [Configuration](./configuration.md)
- [Asset providers](./providers.md)
- [API reference](./api.md)
- [Contributing](./contributing.md)
