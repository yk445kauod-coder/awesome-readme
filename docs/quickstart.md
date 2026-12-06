---
title: "Quick start"
description: "Get Docsmith running."
---

# Quick start

## Install

```bash
npx @egytronic/docsmith --help
```

## Run

```bash
npm run build
npm run dev
npm test
```

## Example

```ts
import { buildReadme } from '@egytronic/docsmith';

const result = buildReadme(process.cwd(), { write: true });
console.log(result.markdown);
```

## More examples

```bash
npx @egytronic/docsmith init
npx @egytronic/docsmith verify --ci
npx @egytronic/docsmith preview
```
