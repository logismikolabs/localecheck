# Changelog

All notable changes to this project will be documented in this file.

## 0.1.0 - 2026-12-28

- Initial release of `localecheck`: locale JSON flattening (including arrays), catalog comparison (`missing-key`, `empty-value`, `placeholder-mismatch`, `untranslated`, `extra-key`), and placeholder comparison for `{{name}}`, `{name}`, and printf styles.
- Source scanning for literal `t('key')` calls, with `unknown-key` errors and opt-in `unused-key` warnings.
- Pseudo-localisation that accents letters, expands vowels, wraps strings in markers, and preserves placeholders, with nested sorted catalog output.
- CLI with `check` and `pseudo` commands, Markdown and JSON reports, configurable `--fail-on`, and a typed library surface.
