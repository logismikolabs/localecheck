# Contributing to localecheck

Thank you for your interest in contributing to `localecheck`!

## Development Setup

1. Ensure Node.js `>= 20.0.0` is installed.
2. Run:

```bash
npm install
npm run typecheck
npm run typecheck:tests
npm run build
npm test
```

## Adding a Feature or Fix

- **Catalogs and placeholders:** catalog flattening lives in `src/catalog.ts` and placeholder parsing in `src/placeholders.ts`; add fixtures to `tests/localecheck.test.ts` for every new placeholder style.
- **Comparison and source scanning:** implement rules in `src/compare.ts` and `src/source.ts`, and document any new rule in the README rules table and in `docs/index.html`.
- **Pseudo-localisation:** keep placeholders intact in `src/pseudo.ts`; a pseudo catalog that breaks interpolation is a bug.
- **Docs site:** update `docs/index.html` when behaviour changes; keep version strings and install commands in sync with `package.json` and the latest GitHub Release.
- **Style:** never use em dashes (`U+2014`) in prose, comments, or documentation. Always run `npm run typecheck`, `npm run build`, and `npm test` before opening a PR.
