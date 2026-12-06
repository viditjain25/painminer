# Contributing to painminer

Contributions expanding public community sources, demand-scoring heuristics, and cluster deduplication are welcome!

## Development Setup

```bash
bun install
bun run typecheck
bun run build
bun test
```

## Good First Issues

- Add keyword-cluster grouping to roll up near-duplicate complaint threads in `src/scorer.ts`
- Add `--days <n>` recency filtering in `src/sources.ts`
- Add CSV export alongside `text`, `json`, and `markdown` in `src/formatters.ts`
- Add offline JSON fixture tests for Reddit & GitHub parsing in `tests/`
