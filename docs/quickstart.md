---
title: "Quick start"
description: "Get Docsmith running from source."
---

# Quick start

## Install

```bash
git clone https://github.com/yk445kauod-coder/docsmith.git
cd docsmith
npm install
npm run build
npm link
docsmith --help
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
docsmith init
docsmith verify --ci
docsmith preview
```
