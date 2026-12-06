# Contributing

Thanks for helping. This project is small on purpose.

## Setup

```bash
npm install
npm run build
npm test
```

## Before a pull request

```bash
npm run typecheck
npm test
node dist/cli.js verify --ci
```

## What makes a good change

- One focused change per pull request.
- A test for every new verifier rule, provider or MCP tool.
- No invented metrics. Every number in a README must be checkable.
- Keep the CLI and the MCP tools in sync. A feature that only exists in one surface is incomplete.
- Update `README.md` or `docs/` when behaviour changes.

## Adding a provider

1. Add the adapter to `src/assets/external.ts`.
2. Register it in `src/assets/providers.ts` with privacy, pricing and an estimate.
3. Add a test for consent, the cost cap and the key check.
4. Document it in `docs/providers.md`.

## Release

The `Release` workflow publishes to npm. Add an `NPM_TOKEN` repository secret, then run the workflow from the Actions tab.

## Style

- Sentence case in documentation.
- Short active sentences.
- Prefer real examples over descriptions of examples.
- No marketing adjectives.
