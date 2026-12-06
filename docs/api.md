---
title: "API reference"
description: "Programmatic and command-line interfaces for Docsmith."
---

# API reference

## CLI

```bash
docsmith --help
docsmith-mcp --help
```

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
