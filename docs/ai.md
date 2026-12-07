# AI drafting

`draft` writes a README section from repository facts. It is opt-in: network is off by default.

```bash
node dist/cli.js draft --section "Install" --allow-network
node dist/cli.js draft --provider openrouter --max-cost 0.25 --allow-network
node dist/cli.js draft --section "Usage" --write --allow-network
```

- `pollinations` is free and needs no key.
- `openrouter` needs `OPENROUTER_API_KEY` and `--max-cost`.
- `gemini` needs `GEMINI_API_KEY` and `--max-cost`.
- `--write` writes `.awesome-readme/draft.md`; it never overwrites `README.md`.
- The prompt includes only repository facts and the current README. Secrets are rejected.

The hosted MCP exposes the same tool as `draft_readme`.
