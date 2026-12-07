# AGENTS.md

## Project
Awesome README — Awesome READMEs your coding agent can trust. Scan, write, verify, score and add motion demos.

## Read first
`README.md`, then `docs/index.md`.

## Commands
- `tsc -p tsconfig.json` — build
- `npm run build && node dist/cli.js init examples/sample && node dist/cli.js --root examples/sample verify` — demo
- `tsx src/cli.ts` — dev
- `npm run build` — prepare
- `npm run build && npm test` — prepublishOnly
- `tsx --test tests/*.test.ts` — test
- `tsc -p tsconfig.json --noEmit` — typecheck

## Structure
- `.github/ISSUE_TEMPLATE/bug_report.yml`
- `.github/ISSUE_TEMPLATE/feature_request.yml`
- `.github/PULL_REQUEST_TEMPLATE.md`
- `.github/workflows/ci.yml`
- `.github/workflows/release.yml`
- `.gitignore`
- `.openhands/memory/2026-12-06.md`
- `.openhands/memory/MEMORY.md`
- `.openhands/specs/2026-12-06-awesome-readme-design.md`
- `.openhands/specs/2026-12-06-awesome-readme-v1.md`
- `CHANGELOG.md`
- `CODE_OF_CONDUCT.md`
- `CONTRIBUTING.md`
- `docs/api.md`
- `docs/assets/demo.gif`
- `docs/assets/design-board.html`
- `docs/assets/design-board.png`
- `docs/assets/github.gif`
- `docs/assets/hero-animated.svg`
- `docs/assets/palette.svg`
- `docs/assets/preview.png`
- `docs/assets/social.png`
- `docs/assets/social.svg`
- `docs/assets/terminal.html`
- `docs/assets/terminal.png`
- `docs/changelog.md`
- `docs/ci.md`
- `docs/configuration.md`
- `docs/context.md`
- `docs/contributing.md`
- `docs/design.md`
- `docs/doctor.md`
- `docs/index.md`
- `docs/llms.md`
- `docs/motion.md`
- `docs/providers.md`
- `docs/quickstart.md`
- `docs/README.md`
- `docs.json`
- `examples/sample/package.json`

## Conventions
- Sentence case, short active sentences.
- No invented numbers; every metric must be true.
- Use `awesome-readme verify` before shipping.

## Verification
```bash
npm test
node ./dist/cli.js verify
node ./dist/cli.js score
```

## Docs
- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [docs/api.md](docs/api.md)
- [docs/changelog.md](docs/changelog.md)
- [docs/ci.md](docs/ci.md)
- [docs/configuration.md](docs/configuration.md)
- [docs/context.md](docs/context.md)
- [docs/contributing.md](docs/contributing.md)
- [docs/design.md](docs/design.md)
- [docs/doctor.md](docs/doctor.md)
- [docs/index.md](docs/index.md)
- [docs/llms.md](docs/llms.md)
- [docs/motion.md](docs/motion.md)
- [docs/providers.md](docs/providers.md)
- [docs/quickstart.md](docs/quickstart.md)
- [docs/README.md](docs/README.md)
- [README.md](README.md)

## Motion
- `awesome-readme motion --template launch --attach`
- `awesome-readme motion poster`

## MCP
- 25 tools, including motion, doctor, changelog, llms and context.
