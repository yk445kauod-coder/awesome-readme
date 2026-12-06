---
title: "Docs CI"
description: "Generate a GitHub Actions workflow that builds, tests, verifies and scores the README."
---

# Docs CI

```bash
awesome-readme ci
awesome-readme ci --write
```

Writes `.github/workflows/docs.yml` with checkout, Node 20, `npm ci`, build, tests, `verify` and `score`.

MCP: `generate_docs_workflow`. `awesome-readme doctor --fix` also writes this workflow.
