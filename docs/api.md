---
title: "API reference"
description: "Programmatic and command-line interfaces for Awesome README."
---

# API reference

## CLI

```bash
node dist/cli.js --help
# MCP server over stdio
node dist/mcp.js
```

After `npm link`, the same commands are available as `awesome-readme` and `awesome-readme-mcp`.

## Entry points

- `./dist/index.js`
- `./dist/index.d.ts`
- `./dist/cli.js`
- `./dist/mcp.js`
- `src/index.ts`

## Example

```ts
import { buildReadme } from '@egytronic/awesome-readme';

const result = buildReadme(process.cwd(), { write: true });
console.log(result.markdown);
```
