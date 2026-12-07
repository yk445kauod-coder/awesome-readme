---
title: "Configuration"
description: "Settings and environment variables for Awesome README."
---

# Configuration

## Environment variables

| Variable | Used in | Documented |
| --- | --- | --- |
| `AWESOME_README_ALLOW_NETWORK` | `src/assets/providers.ts` | Yes |
| `AWESOME_README_ROOT` | `src/mcp.ts` | Yes |

## Scripts

| Script | Command |
| --- | --- |
| `build` | `tsc -p tsconfig.json` |
| `demo` | `npm run build && node dist/cli.js init examples/sample && node dist/cli.js --root examples/sample verify` |
| `dev` | `tsx src/cli.ts` |
| `prepublishOnly` | `npm run build && npm test` |
| `test` | `tsx --test tests/*.test.ts` |
| `typecheck` | `tsc -p tsconfig.json --noEmit` |
