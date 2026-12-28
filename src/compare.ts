import { extractPlaceholders, samePlaceholders } from './placeholders.js';
import type { Finding } from './types.js';

export interface CompareOptions {
  /** Report target strings identical to the base string. Defaults to true. */
  flagUntranslated?: boolean;
}

function preview(value: string): string {
  const single = value.replace(/\s+/g, ' ').trim();
  return single.length > 60 ? `${single.slice(0, 57)}...` : single;
}

/** Compare one target catalog against the base catalog. */
export function compareLocales(
  baseLocale: string,
  base: Map<string, string>,
  targetLocale: string,
  target: Map<string, string>,
  options: CompareOptions = {},
): Finding[] {
  const findings: Finding[] = [];

  for (const [key, baseValue] of base) {
    if (!target.has(key)) {
      findings.push({
        rule: 'missing-key',
        severity: 'error',
        locale: targetLocale,
        key,
        message: `${targetLocale}: key "${key}" is missing (${baseLocale}: "${preview(baseValue)}")`,
      });
      continue;
    }

    const value = target.get(key) ?? '';
    if (value.trim() === '') {
      findings.push({
        rule: 'empty-value',
        severity: 'error',
        locale: targetLocale,
        key,
        message: `${targetLocale}: key "${key}" is empty`,
      });
      continue;
    }

    const expected = extractPlaceholders(baseValue);
    const actual = extractPlaceholders(value);
    if (!samePlaceholders(expected, actual)) {
      findings.push({
        rule: 'placeholder-mismatch',
        severity: 'error',
        locale: targetLocale,
        key,
        message: `${targetLocale}: key "${key}" uses [${actual.join(', ')}], expected [${expected.join(', ')}]`,
      });
    }

    if (options.flagUntranslated !== false && value === baseValue && /[A-Za-z]/.test(baseValue)) {
      findings.push({
        rule: 'untranslated',
        severity: 'warning',
        locale: targetLocale,
        key,
        message: `${targetLocale}: key "${key}" is identical to ${baseLocale}`,
      });
    }
  }

  for (const key of target.keys()) {
    if (!base.has(key)) {
      findings.push({
        rule: 'extra-key',
        severity: 'warning',
        locale: targetLocale,
        key,
        message: `${targetLocale}: key "${key}" does not exist in ${baseLocale}`,
      });
    }
  }

  return findings;
}

/** Report empty strings in the base catalog itself. */
export function checkBaseLocale(baseLocale: string, base: Map<string, string>): Finding[] {
  const findings: Finding[] = [];
  for (const [key, value] of base) {
    if (value.trim() === '') {
      findings.push({
        rule: 'empty-value',
        severity: 'error',
        locale: baseLocale,
        key,
        message: `${baseLocale}: key "${key}" is empty`,
      });
    }
  }
  return findings;
}
