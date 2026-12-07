---
title: "Motion demos"
description: "Design an animated project demo from repository facts, render it as SVG, HTML and GIF, and attach it to the README."
---

# Motion demos

Awesome README turns a storyboard into a motion demo: an animated SVG, a self-contained HTML player with play/pause/scrub, and a GIF for GitHub. Everything is local and offline. The agent designs the scenes; the tool renders and attaches them.

## Quick start

```bash
node dist/cli.js motion --auto --format svg,gif,html --attach
```

The command writes:

- `.awesome-readme/motion.json` — the editable storyboard.
- `.awesome-readme/assets/motion-demo.svg` — the animated SVG.
- `.awesome-readme/assets/motion-demo.gif` — the GIF, when Chromium is available.
- `.awesome-readme/motion.html` — the player.
- a `Motion demo` section in `.awesome-readme/readme.json`, then re-renders `README.md`.

## Storyboard

```json
{
  "version": 1,
  "title": "Awesome README",
  "tagline": "READMEs your coding agent can trust.",
  "width": 1200,
  "height": 630,
  "fps": 8,
  "duration": 8,
  "palette": {
    "bg": "#05070d",
    "panel": "#0b1220",
    "ink": "#e5e7eb",
    "muted": "#94a3b8",
    "line": "#1f2937",
    "accent": "#a3e635",
    "accent2": "#22d3ee",
    "score": "#f472b6"
  },
  "scenes": [
    { "kind": "title", "title": "Awesome README", "subtitle": "READMEs your coding agent can trust." },
    { "kind": "terminal", "title": "One command, real checks", "lines": [
      { "text": "$ awesome-readme init", "tone": "prompt" },
      { "text": "✔ README written to README.md", "tone": "ok" },
      { "text": "$ awesome-readme verify", "tone": "prompt" },
      { "text": "pass 50 · fail 0", "tone": "info" },
      { "text": "$ awesome-readme score", "tone": "prompt" },
      { "text": "100/100  grade A", "tone": "score" }
    ] },
    { "kind": "stats", "title": "What ships", "stats": [
      { "label": "tests", "value": "41" },
      { "label": "MCP tools", "value": "16" }
    ] },
    { "kind": "cards", "title": "How it works", "cards": [
      { "title": "Scan", "body": "Manifests, scripts, bins, env vars, tests, CI and images." }
    ] },
    { "kind": "score", "title": "Ship docs your agent can trust", "value": 100, "grade": "A" }
  ]
}
```

## Scenes

| Scene | What it shows |
| --- | --- |
| `title` | Name, tagline and meta line. |
| `terminal` | A terminal window with prompt, success, info and score tones. |
| `stats` | Up to four big numbers. |
| `cards` | Up to four feature cards. |
| `score` | A count-up score, grade, bar and notes. |

Scenes accept an optional `duration` in seconds. `duration` on the spec scales the timeline to the requested total.

## CLI

```bash
# print the auto storyboard without rendering
node dist/cli.js motion --dry-run

# use a storyboard designed by an agent
node dist/cli.js motion --spec .awesome-readme/motion.json --format svg,gif,html --attach

# attach at the top and override the storyboard facts
node dist/cli.js motion --auto --attach --position 0 \
  --score 100 --tests 41 --mcp-tools 16 --verify 50,0,0,7
```

Options: `--spec`, `--auto`, `--format`, `--attach`, `--title`, `--theme`, `--fps`, `--duration`, `--width`, `--height`, `--score`, `--tests`, `--mcp-tools`, `--verify`, `--position`, `--force`, `--dry-run`.

## MCP

Agents get three tools:

- `plan_motion_demo` — build the auto storyboard from repository facts.
- `make_motion_demo` — render the spec, attach it, and return paths.
- `attach_motion_demo` — insert an existing render into README.md.

## Auto storyboard

The auto storyboard reads the repository: the entry point and bins for terminal commands, the docs and test counts, the workflows, the score and the verify summary. It never invents a command. Pass `score`, `testCount`, `mcpTools` and `verify` when the caller already knows them.

## GIF

The GIF uses headless Chromium to capture frames from the HTML player and `gifenc` to encode them. Set `CHROME_PATH` or `CHROMIUM_PATH` if Chromium is not on `PATH`. Without Chromium, Awesome README still writes the animated SVG and the HTML player and returns a warning.

## Accessibility

- The SVG has a title, a description and a text caption.
- The HTML player has play/pause and a scrub control.
- `prefers-reduced-motion` turns off the cursor loop.
- Every scene has a text equivalent; the GIF is not the only source of the facts.


## Templates

- `auto` — title, terminal, stats, cards and score.
- `launch` — title, terminal, a quick-start code scene, stats and score.

```bash
awesome-readme motion --template launch --attach
```

## Code scenes

```json
{ "kind": "code", "title": "Quick start", "language": "bash", "lines": ["npm install", "npx awesome-readme init"] }
```

## Poster

```bash
awesome-readme motion --poster
awesome-readme motion poster --spec .awesome-readme/motion.json --time 8
```

Writes `.awesome-readme/assets/motion-poster.png` for a social card or a static fallback.

## Validate, detach, list

```bash
awesome-readme motion validate --spec .awesome-readme/motion.json
awesome-readme motion detach
awesome-readme motion templates
```

MCP: `list_motion_templates`, `validate_motion_demo`, `make_motion_poster`, `detach_motion_demo`.
