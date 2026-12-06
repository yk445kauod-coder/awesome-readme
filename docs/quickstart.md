---
title: "Quick start"
description: "Get Docsmith running."
---

# Quick start

## Install

```bash
npx -y -p @egytronic/docsmith docsmith --help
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
npx -y -p @egytronic/docsmith docsmith init
npx -y -p @egytronic/docsmith docsmith verify --ci
npx -y -p @egytronic/docsmith docsmith preview
```
