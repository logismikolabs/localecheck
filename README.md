<p align="center">
  <img src="./assets/social-preview.svg" alt="localecheck by Logismiko Labs: translation catalog QA and pseudo-localisation" width="100%" />
</p>

# localecheck

> Internationalisation QA for translation catalogs: missing and extra keys, placeholder mismatches, untranslated strings, source key usage, and pseudo-localisation.

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 7.0" />
  <img src="https://img.shields.io/badge/Dependencies-0-0D9488" alt="Zero dependencies" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=node.js&logoColor=white" alt="Node.js >= 20" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-0D9488" alt="License: MIT" /></a>
  <a href="https://github.com/logismikolabs"><img src="https://img.shields.io/badge/by-Logismiko_Labs-0B1220?logo=github&logoColor=2DD4BF" alt="by Logismiko Labs" /></a>
  <a href="https://github.com/logismikolabs/localecheck/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/logismikolabs/localecheck/ci.yml?branch=main" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@logismikolabs/localecheck"><img src="https://img.shields.io/npm/v/@logismikolabs/localecheck?label=npm" alt="npm version" /></a>
  <a href="https://github.com/logismikolabs/localecheck/releases"><img src="https://img.shields.io/github/v/release/logismikolabs/localecheck" alt="Latest release" /></a>
</p>

<p align="center">
  <a href="https://logismikolabs.github.io/localecheck/"><img src="https://img.shields.io/badge/Documentation-334155?style=for-the-badge" alt="Documentation" /></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/Quick_Start-0F766E?style=for-the-badge" alt="Quick Start" /></a>
  <a href="#what-it-checks"><img src="https://img.shields.io/badge/Rules-334155?style=for-the-badge" alt="Rules" /></a>
  <a href="#library"><img src="https://img.shields.io/badge/Library-334155?style=for-the-badge" alt="Library" /></a>
</p>

`localecheck` is a dependency-free TypeScript CLI and library that keeps `<locale>.json` catalogs in sync. Point it at a directory of JSON catalogs and a base locale; it reports missing keys, empty values, extra keys, placeholder drift, and untranslated strings. Optionally scan your source for `t('key')` calls to find unknown and unused keys, and generate a pseudo-localised catalog to test layout overflow.

## What it checks

| Rule | Severity | Meaning |
| --- | --- | --- |
| `missing-key` | error | A key in the base locale is absent from a target catalog |
| `empty-value` | error | A catalog value is an empty or whitespace-only string |
| `placeholder-mismatch` | error | A translation uses different placeholders than the base string |
| `unknown-key` | error | Source calls `t('key')` with a key that is not in the base catalog |
| `extra-key` | warning | A target catalog has a key the base locale does not |
| `untranslated` | warning | A target value is identical to the base value |
| `unused-key` | warning | With `--unused`: a base key was not found in the scanned source |

## Installation

Install from npm:

```bash
npm install -D @logismikolabs/localecheck
```

Or run it without installing it first:

```bash
npx @logismikolabs/localecheck --help
```

Or run directly from source:

```bash
git clone https://github.com/logismikolabs/localecheck.git
cd localecheck
npm install
npm run build
node dist/cli.js --help
```

The package publishes a `localecheck` bin when installed.

## GitHub Actions

```yaml
- uses: logismikolabs/localecheck@v0.1.0
  with:
    args: check --locales ./locales --base en --report localecheck-report.md
```

`args` is passed straight to the `localecheck` CLI, and `version` selects the npm release to run (default `latest`).

## Quick start

Catalogs are flat or nested JSON files named `<locale>.json`:

```json
{
  "nav": { "home": "Home", "signIn": "Sign in" },
  "cart": { "items": "You have {count} items" }
}
```

Compare every catalog against the base locale:

```bash
localecheck check --locales ./locales --base en --report localecheck-report.md
```

Also check source key usage:

```bash
localecheck check --locales ./locales --source src/app.ts --source src/cart.ts --unused
```

Generate a pseudo-localised catalog for overflow testing:

```bash
localecheck pseudo --locales ./locales --base en --out ./locales/pseudo.json
```

The command exits `1` when any error-level finding exists. Pass `--fail-on warning` to fail on warnings too.

## Supported placeholder styles

- `{{name}}` (mustache)
- `{name}` (single braces with a letter or underscore start)
- ICU argument placeholders such as `{count, plural, ...}` and `{gender, select, ...}`, compared by argument name
- `%s`, `%d`, `%i`, `%f`, optional flags and width, and positional forms such as `%1$s`

Pseudo-localisation accents every letter, expands vowels, wraps strings in `⟦ ... ⟧`, and preserves placeholders so the pseudo catalog still interpolates.

## Library

```ts
import { flattenLocale, compareLocales, pseudoLocalize } from '@logismikolabs/localecheck';

const base = flattenLocale({ title: 'Hello {name}' });
const fr = flattenLocale({ title: 'Bonjour {nom}' });
const findings = compareLocales('en', base, 'fr', fr); // placeholder-mismatch on title
const pseudo = pseudoLocalize('Hello {name}');
```

Exports: `flattenLocale`, `unflattenLocale`, `sortNestedKeys`, `extractPlaceholders`, `samePlaceholders`, `compareLocales`, `checkBaseLocale`, `extractSourceKeys`, `checkSourceKeys`, `pseudoLocalize`, `pseudoCatalog`, `formatText`, `formatMarkdown`, `countBySeverity`, `hasFindingAtOrAbove`, `sortFindings`, and the `Finding`, `CheckSummary`, `Severity` types.

## Limits, stated plainly

- Catalogs are JSON only. YAML, `.po`, `.xliff`, or ICU message format files are not parsed.
- Source scanning finds literal `t('key')`, `t("key")`, `t(\`key\`)`, and member calls such as `i18n.t('key')`. Dynamic keys, keys built by concatenation, and other APIs are not traced; an `unused-key` warning may be a false positive for those.
- Placeholder checks compare sets, not order, so a rearranged sentence that keeps every placeholder passes. ICU plural and select messages are compared by their argument name; plural categories, branch bodies, and pluralisation rules are not validated.
- Pseudo-localisation is intended for layout checks, not for human reading.

## Ecosystem

- [Documentation site](https://logismikolabs.github.io/localecheck/): features, workflow, and quick start.
- [Logismiko Labs](https://github.com/logismikolabs): the other open-source tools and standards from this studio.
- Need help fixing what these checks find? See [Logismiko Labs services](https://logismikolabs.com/#services).
- Writing: [all engineering notes](https://logismikolabs.com/writing/), including the web application practice behind this tool.

## Development

```bash
npm run typecheck
npm run typecheck:tests
npm run build
npm test
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for release history.

## License

MIT © [logismikolabs](https://github.com/logismikolabs)

---

<p align="center">
  <a href="https://github.com/logismikolabs">
    <img src="./assets/logismikolabs.jpg" alt="Logismiko Labs: Measured tools for shipping software." width="560" />
  </a>
</p>
<p align="center">
  Built and maintained by <a href="https://github.com/logismikolabs"><strong>Logismiko Labs</strong></a> · <a href="mailto:logismikolabs@gmail.com">logismikolabs@gmail.com</a>
</p>
