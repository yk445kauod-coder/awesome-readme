---
title: "API reference"
description: "Programmatic and command-line interfaces for Docsmith."
---

# API reference

## CLI

```bash
node dist/cli.js --help
# MCP server over stdio
node dist/mcp.js
```

After `npm link`, the same commands are available as `docsmith` and `docsmith-mcp`.

## Entry points

- `./dist/index.js`
- `./dist/index.d.ts`
- `./dist/cli.js`
- `./dist/mcp.js`
- `src/index.ts`

## Example

```ts
import { buildReadme } from '@egytronic/docsmith';

const result = buildReadme(process.cwd(), { write: true });
console.log(result.markdown);
```
