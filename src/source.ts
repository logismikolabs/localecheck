import type { Finding } from './types.js';

const CALL = /\bt\(\s*(['"`])([^'"`\n]+)\1/g;

/**
 * Extract literal translation keys from source text. Matches t('key'),
 * t("key"), t(`key`), and member calls such as i18n.t('key') because the
 * method name still ends with the t( call pattern.
 */
export function extractSourceKeys(text: string): Set<string> {
  const keys = new Set<string>();
  for (const match of text.matchAll(CALL)) keys.add(match[2]!);
  return keys;
}

export interface SourceCheckOptions {
  /** Report base keys that never appear in the scanned source. Defaults to false. */
  flagUnused?: boolean;
}

export function checkSourceKeys(
  baseLocale: string,
  base: Map<string, string>,
  sourceKeys: Set<string>,
  options: SourceCheckOptions = {},
): Finding[] {
  const findings: Finding[] = [];

  for (const key of [...sourceKeys].sort()) {
    if (!base.has(key)) {
      findings.push({
        rule: 'unknown-key',
        severity: 'error',
        key,
        message: `source uses key "${key}" which does not exist in ${baseLocale}`,
      });
    }
  }

  if (options.flagUnused) {
    for (const key of [...base.keys()].sort()) {
      if (!sourceKeys.has(key)) {
        findings.push({
          rule: 'unused-key',
          severity: 'warning',
          locale: baseLocale,
          key,
          message: `${baseLocale}: key "${key}" was not found in the scanned source`,
        });
      }
    }
  }

  return findings;
}
