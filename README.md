# Awesome README

<p align="center"><strong>READMEs your coding agent can trust.</strong></p>

<p align="center">
  <img src="https://img.shields.io/github/actions/workflow/status/yk445kauod-coder/awesome-readme/ci.yml?style=for-the-badge&label=CI&branch=main" alt="CI passing">
  <img src="https://img.shields.io/github/v/release/yk445kauod-coder/awesome-readme?style=for-the-badge&label=release&color=0ea5e9" alt="Release v0.1.0">
  <img src="https://img.shields.io/badge/tests-62%20passing-2ea043?style=for-the-badge&logo=githubactions&logoColor=white" alt="62 tests passing">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7">
  <img src="https://img.shields.io/badge/license-MIT-a3e635?style=for-the-badge" alt="MIT license">
  <img src=".awesome-readme/assets/badge-score.svg" alt="README score 100/100">
</p>

## Motion demo

<p align="center"><img src=".awesome-readme/assets/motion-demo.gif" alt="Awesome README motion demo" width="1000"></p>

<p align="center"><sub>Launch storyboard — generated with Awesome README motion.</sub></p>

## What it does

Awesome README scans a repository, writes the README from facts, verifies the commands it can, scores it 0–100 and renders a motion demo. It ships as a local-first CLI and a 30-tool hosted MCP.

```bash
node dist/cli.js init
node dist/cli.js verify
node dist/cli.js score
node dist/cli.js motion --template brag
```

## Why it exists

READMEs rot. Commands break. Numbers get invented. Agents repeat all of it with confidence. Awesome README treats docs like a test suite: deterministic, inspectable and honest about what it does not know.

## How it works

| Step | What it does |
| --- | --- |
| Scan | Manifest, scripts, bins, env, CI, tests, docs and images. |
| Plan | Sections, badges and commands from the facts. |
| Render | Markdown, preview, hero, social card and badges. |
| Verify | Safe commands, local links, images and claims. |
| Score | 0–100 with concrete fixes. |
| Motion | Storyboard to SVG, HTML player, GIF and poster. |

## Motion studio

<p align="center"><img src=".awesome-readme/assets/motion-demo.gif" alt="Awesome README motion demo" width="1000"></p>
<p align="center"><a href="https://awesome-readme-gallery.pages.dev/#playground"><strong>Try the live playground</strong></a></p>
<p align="center"><sub>Launch storyboard — generated from this repository.</sub></p>
<p align="center"><a href="https://awesome-readme-gallery.pages.dev"><strong>Open the landing page</strong></a> · <a href="https://awesome-readme-gallery.pages.dev/brag/player.html"><strong>Watch the brag launch cut</strong></a></p>

## Draft with AI (opt-in)

Fact-grounded, network off by default. Pollinations is free; OpenRouter and Gemini need keys and --max-cost.

```bash
node dist/cli.js draft --section "Install" --allow-network
node dist/cli.js draft --section "Install" --apply --allow-network
node dist/cli.js draft --provider openrouter --max-cost 0.25 --allow-network
```

## MCP

The hosted MCP is on Cloudflare Workers. 30 tools: scan, plan, render, verify, score, motion, doctor, llms.txt, AGENTS.md and docs. No AI keys are used by default; external launch-video providers are opt-in. The 30th tool is `draft_readme`: fact-grounded AI drafting, off by default.

```json
{
  "mcpServers": {
    "awesome-readme": {
      "type": "http",
      "url": "https://awesome-readme-mcp.yk445kauod.workers.dev/mcp"
    }
  }
}
```

## Real examples

These are runnable, not screenshots:

- [examples/real](examples/real) — a real CLI that the tool scans, verifies and scores. Run `bash examples/real/run.sh`.
- [examples/mcp-client](examples/mcp-client) — a real JSON-RPC client for the hosted MCP. Run `node examples/mcp-client/client.mjs`.
- [examples/preview](examples/preview) — the landing page and five motion demos.
- [action.yml](action.yml) — a composite GitHub Action that verifies and scores the caller's README on every PR.

## Install

From source:

```bash
git clone https://github.com/yk445kauod-coder/awesome-readme
cd awesome-readme
npm install
npm run build
node dist/cli.js --help
```

## Docs

[Quickstart](docs/quickstart.md) · [Configuration](docs/configuration.md) · [Motion](docs/motion.md) · [Doctor](docs/doctor.md) · [API](docs/api.md) · [AI drafting](docs/ai.md) · [Design](docs/design.md) · [Action](docs/action.md) · [Contributing](CONTRIBUTING.md)

## Usage

Run the CLI from the repository root:

```bash
node dist/cli.js init
node dist/cli.js verify
node dist/cli.js score
node dist/cli.js motion --template brag
```

## Tests

`npm test` runs 62 tests. `node dist/cli.js verify` checks the README and commands; `score` returns 100/100.

## Environment

`AWESOME_README_ROOT` points the MCP at another repository. `AWESOME_README_ALLOW_NETWORK=1` enables opt-in external asset providers. `CHROME_PATH` or `CHROMIUM_PATH` selects Chromium for GIF motion. `OPENAI_API_KEY`, `SCREENSHOTONE_ACCESS_KEY`, `REPLICATE_API_TOKEN`, `FAL_KEY` and `STABILITY_API_KEY` are optional external asset providers. `OPENROUTER_API_KEY` and `GEMINI_API_KEY` enable the optional AI drafting providers. No AI keys are used by default.

## License

MIT. See [LICENSE](LICENSE).

## Status

62 tests · 82 pass · 0 fail · 1 warn · 6 skip · 100/100 · 26 local tools · 30 hosted · MIT.

---

<p align="center"><a href="https://github.com/yk445kauod-coder/awesome-readme">github.com/yk445kauod-coder/awesome-readme</a></p>

<sub>README generated and verified with Awesome README.</sub>
