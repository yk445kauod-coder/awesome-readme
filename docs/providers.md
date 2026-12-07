---
title: "Asset providers"
description: "Local and external providers, consent, cost caps and caching."
---

# Asset providers

Awesome README generates assets locally by default. External providers are opt-in and never run on their own.

## Local providers

| Provider | Kinds | Cost | Network |
| --- | --- | --- | --- |
| `local-svg` | hero, social, badge, illustration | free | none |
| `local-code` | code card | free | none |
| `local-chart` | bar chart | free | none |

Local assets are deterministic SVGs. The same request produces the same file, so a rebuild does not create diff noise.

## External providers

| Provider | Kinds | Key | Estimate | What leaves the machine |
| --- | --- | --- | --- | --- |
| `openai-image` | hero, illustration | `OPENAI_API_KEY` | about $0.04 per image | the prompt |
| `screenshotone` | screenshot | `SCREENSHOTONE_ACCESS_KEY` | about $0.01 per shot | the target URL |
| `kroki` | diagram | none | free public service | the diagram source |
| `iconify` | icon | none | free public service | the icon name |
| `quickchart` | chart | none | free tier | the chart source |
| `shields` | badge | none | free | the badge text |

`replicate-image`, `fal-image` and `stability-image` are declared in the registry but not implemented in v1. `awesome-readme providers` marks them accordingly.

Estimates are estimates. Check the provider's current pricing before a large batch.

## Consent, cost and cache

External calls are gated by four checks:

1. Network is off unless you pass `--allow-network` or set `AWESOME_README_ALLOW_NETWORK=1`.
2. The first call returns a consent card. Nothing is sent until you pass `--confirm`.
3. The estimate must be at or below `--max-cost` (default `0`).
4. The provider key must be set in the environment.

Successful responses are cached in `.awesome-readme/cache/assets/` by a hash of the request. Delete that folder to refresh. If an external call fails and the kind has a local equivalent, Awesome README uses the local asset and returns the provider error.

## Commands

```bash
awesome-readme providers
```

```bash
awesome-readme --allow-network --max-cost 0.10 assets generate hero \
  --provider openai-image \
  --prompt "a calm terminal gradient, no text" \
  --style terminal \
  --confirm
```

```bash
awesome-readme assets list
```

The same operations are exposed as MCP tools: `list_providers`, `generate_asset`, `make_hero`, `make_social_preview` and `make_badges`.
