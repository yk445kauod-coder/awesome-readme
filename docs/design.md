---
title: "Design"
description: "The Awesome README design system: palette, type, motion, screenshots and external badges."
---

# Design

Awesome README looks like the thing it produces: a terminal-native, high-contrast README with a lime action color, a cyan signal color, and a pink score. The system is built for GitHub, Mintlify, Starlight and Fumadocs.

## Palette

![Awesome README palette](./assets/palette.svg)

| Token | Hex | Role |
| --- | --- | --- |
| ink | `#05070D` | canvas |
| panel | `#0B1220` | surfaces and terminal chrome |
| line | `#1F2937` | borders and rules |
| text | `#E5E7EB` | body copy |
| muted | `#94A3B8` | secondary copy |
| lime | `#A3E635` | action, success and the primary accent |
| cyan | `#22D3EE` | signal, links and the secondary accent |
| pink | `#F472B6` | score and highlights |

## Type

- Display: 76/0.98, -0.045em, 750.
- Heading: 34/1.1, -0.03em, 650.
- Body: 16/1.6, regular.
- Mono: 13/1.8 for commands and numbers.

## Motion

Motion is part of the product, not decoration. The README opens with a terminal GIF, an animated wave header and a typing line. The preview and docs use the same timings.

| Token | Value | Use |
| --- | --- | --- |
| press | 120ms | buttons and links |
| hover | 220ms | cards and rows |
| reveal | 600ms | screenshots and sections |
| typing | 2.8s loop | the hero line |

Every animation respects `prefers-reduced-motion: reduce`.

## Screenshots

![Awesome README design system](./assets/design-board.png)

![Awesome README preview](./assets/preview.png)

![Awesome README CLI](./assets/terminal.png)

## External services

- [shields.io](https://shields.io) for CI, release, tests, TypeScript, score, MCP and PR badges.
- [readme-typing-svg](https://github.com/DenverCoder1/readme-typing-svg) for the animated hero line.
- [capsule-render](https://github.com/kyechan99/capsule-render) for the animated wave header.
- [thum.io](https://thum.io) for the repository screenshot.
- OpenAI and ScreenshotOne asset providers for generated heroes and screenshots, opt-in with keys, `--confirm`, a cost cap and caching.

## Accessibility

- One real `<h1>` per README.
- Text alternatives on every badge and screenshot.
- Contrast checked on the dark palette; lime on ink is AA for large text, body copy uses text/muted.
- Reduced motion disables the wave, typing, scan and cursor loops.
