#!/usr/bin/env node
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { listFlag, parseCli, stringFlag } from './args.js';
import type { FlagKind } from './args.js';
import { flattenLocale, sortNestedKeys, unflattenLocale } from './catalog.js';
import { checkBaseLocale, compareLocales } from './compare.js';
import { pseudoCatalog } from './pseudo.js';
import { formatMarkdown, formatText, hasFindingAtOrAbove, sortFindings } from './report.js';
import { checkSourceKeys, extractSourceKeys } from './source.js';
import type { CheckSummary, Finding, Severity } from './types.js';

const USAGE = `localecheck <command> [options]

Commands:
  check    Compare translation catalogs and scan source for key usage
  pseudo   Generate a pseudo-localised catalog from the base locale

check options:
  --locales <dir>    Directory of <locale>.json catalogs (required)
  --base <locale>    Base locale file name without .json (default: en)
  --source <file>    Source file to scan for t('key') calls (repeatable)
  --unused           Also report base keys absent from the scanned source
  --report <file>    Write a Markdown report
  --json <file>      Write machine-readable findings
  --fail-on <level>  error (default), warning, or info

pseudo options:
  --locales <dir>    Directory of <locale>.json catalogs (required)
  --base <locale>    Locale to pseudo-localise (default: en)
  --out <file>       Output JSON file (required)`;

const SPEC: Record<string, FlagKind> = {
  help: 'boolean',
  locales: 'string',
  base: 'string',
  source: 'list',
  unused: 'boolean',
  report: 'string',
  json: 'string',
  'fail-on': 'string',
  out: 'string',
};

async function loadCatalogFile(file: string): Promise<Map<string, string>> {
  const text = await readFile(file, 'utf8');
  let doc: unknown;
  try {
    doc = JSON.parse(text) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot parse ${file} as JSON: ${reason}`);
  }
  return flattenLocale(doc);
}

async function loadLocaleDir(dir: string): Promise<Map<string, Map<string, string>>> {
  const full = resolve(process.cwd(), dir);
  const entries = await readdir(full);
  const files = entries.filter((name) => name.endsWith('.json')).sort();
  if (files.length === 0) throw new Error(`No .json locale files found in ${dir}`);
  const locales = new Map<string, Map<string, string>>();
  for (const file of files) {
    locales.set(basename(file, '.json'), await loadCatalogFile(join(full, file)));
  }
  return locales;
}

function requireBase(locales: Map<string, Map<string, string>>, baseLocale: string): Map<string, string> {
  const base = locales.get(baseLocale);
  if (!base) {
    throw new Error(`Base locale "${baseLocale}" not found (available: ${[...locales.keys()].join(', ')})`);
  }
  return base;
}

async function runCheck(flags: Record<string, string | boolean | string[]>): Promise<number> {
  const localesDir = stringFlag(flags, 'locales');
  if (!localesDir) throw new Error('check needs --locales <dir>');
  const locales = await loadLocaleDir(localesDir);
  const baseLocale = stringFlag(flags, 'base') ?? 'en';
  const base = requireBase(locales, baseLocale);

  const findings: Finding[] = [...checkBaseLocale(baseLocale, base)];
  const targetLocales = [...locales.keys()].filter((locale) => locale !== baseLocale).sort();
  for (const locale of targetLocales) {
    findings.push(...compareLocales(baseLocale, base, locale, locales.get(locale)!));
  }

  const sourceFiles = listFlag(flags, 'source');
  if (sourceFiles.length > 0) {
    const keys = new Set<string>();
    for (const file of sourceFiles) {
      const text = await readFile(resolve(process.cwd(), file), 'utf8');
      for (const key of extractSourceKeys(text)) keys.add(key);
    }
    findings.push(...checkSourceKeys(baseLocale, base, keys, { flagUnused: flags.unused === true }));
  }

  const summary: CheckSummary = {
    baseLocale,
    locales: targetLocales,
    keys: base.size,
    findings: sortFindings(findings),
  };

  console.log(formatText(summary));

  const report = stringFlag(flags, 'report');
  if (report) {
    await writeFile(resolve(process.cwd(), report), formatMarkdown(summary), 'utf8');
    console.log(`report written to ${report}`);
  }

  const jsonFile = stringFlag(flags, 'json');
  if (jsonFile) {
    await writeFile(resolve(process.cwd(), jsonFile), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  }

  const failOnRaw = stringFlag(flags, 'fail-on') ?? 'error';
  if (failOnRaw !== 'error' && failOnRaw !== 'warning' && failOnRaw !== 'info') {
    throw new Error(`--fail-on must be error, warning, or info (got ${failOnRaw})`);
  }
  const level: Severity = failOnRaw;
  return hasFindingAtOrAbove(summary.findings, level) ? 1 : 0;
}

async function runPseudo(flags: Record<string, string | boolean | string[]>): Promise<number> {
  const localesDir = stringFlag(flags, 'locales');
  if (!localesDir) throw new Error('pseudo needs --locales <dir>');
  const out = stringFlag(flags, 'out');
  if (!out) throw new Error('pseudo needs --out <file>');
  const locales = await loadLocaleDir(localesDir);
  const baseLocale = stringFlag(flags, 'base') ?? 'en';
  const base = requireBase(locales, baseLocale);

  const pseudo = pseudoCatalog(base);
  const nested = sortNestedKeys(unflattenLocale(pseudo));
  await writeFile(resolve(process.cwd(), out), `${JSON.stringify(nested, null, 2)}\n`, 'utf8');
  console.log(`pseudo locale from ${baseLocale}: ${pseudo.size} strings written to ${out}`);
  return 0;
}

export async function main(argv: string[]): Promise<number> {
  const parsed = parseCli(argv, SPEC);
  const command = parsed.command;
  if (!command || parsed.flags.help === true) {
    console.log(USAGE);
    return 0;
  }
  if (command === 'check') return runCheck(parsed.flags);
  if (command === 'pseudo') return runPseudo(parsed.flags);
  throw new Error(`Unknown command ${command}. Run localecheck --help for usage.`);
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error(`localecheck: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  });
