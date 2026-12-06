---
title: "Docsmith"
description: "READMEs your coding agent can trust. Scan a repo, write the README from facts, and verify every command before it ships."
---

# Docsmith

READMEs your coding agent can trust. Scan a repo, write the README from facts, and verify every command before it ships.

## Why Docsmith

Coding agents ship code faster than docs. READMEs go stale, commands break, images 404, and claims drift. The first thing a developer reads is often the last thing anyone checked. Docsmith scans the repository, writes the README from facts, and verifies every command before it ships.

## Highlights

- Local-first: hero, social card and badges without network.
- Verifier: commands, paths, images, versions, env vars and claims.
- 13 MCP tools for Claude Code, Cursor, Codex and OpenHands.
- Docs for Mintlify, Starlight and Fumadocs.

## How it works

| Step | What it does |
| --- | --- |
| Scan | Reads `package.json`, scripts, bins, env vars, tests, CI and images. |
| Plan | Chooses the theme, sections, badges, hero and social card. |
| Verify | Checks commands, paths, images, package version, env vars and zero-dependency claims. |

The render step writes `README.md` and `.docsmith/assets`; commit both.

## What gets verified

- Commands in fenced blocks: they must be known package scripts, bins or tools; commands that cannot be checked locally are reported as skipped.
- Paths and images: local references must resolve.
- Package version and license.
- Zero-dependency claims.
- Environment variables used in the source must appear in the README.
- The score is Docsmith's local rubric, not an external audit.

## Safety

Docsmith is local-first. `init`, `verify` and `score` make no network calls by default. External asset providers are opt-in and require `DOCSMITH_ALLOW_NETWORK=1`, provider keys where required (`OPENAI_API_KEY`, `SCREENSHOTONE_ACCESS_KEY`, `REPLICATE_API_TOKEN`, `FAL_KEY`, `STABILITY_API_KEY`), `--confirm` and a cost cap. Set `DOCSMITH_ROOT` to point MCP at another repository.

## Install

```bash
git clone https://github.com/yk445kauod-coder/docsmith.git
cd docsmith
npm install
npm run build
node dist/cli.js --help
# optional: npm link
```

The docs use `docsmith` for brevity. If you did not run `npm link`, replace it with `node dist/cli.js`.

## Next steps

- [Quick start](./quickstart.md)
- [Configuration](./configuration.md)
- [Asset providers](./providers.md)
- [API reference](./api.md)
- [Contributing](./contributing.md)
