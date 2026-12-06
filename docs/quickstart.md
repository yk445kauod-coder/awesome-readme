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
node dist/cli.js --help
# optional: npm link
```

The docs use `docsmith` for brevity. If you did not run `npm link`, replace it with `node dist/cli.js`.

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
node dist/cli.js init
node dist/cli.js verify --ci
node dist/cli.js score
node dist/cli.js preview
```
