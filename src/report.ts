import type { CheckSummary, Finding, Severity } from './types.js';

const SEVERITY_ORDER: Record<Severity, number> = { info: 0, warning: 1, error: 2 };

export function countBySeverity(findings: { severity: Severity }[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  for (const finding of findings) counts[finding.severity] += 1;
  return counts;
}

export function hasFindingAtOrAbove(findings: { severity: Severity }[], level: Severity): boolean {
  const threshold = SEVERITY_ORDER[level];
  return findings.some((finding) => SEVERITY_ORDER[finding.severity] >= threshold);
}

export function formatText(summary: CheckSummary): string {
  const counts = countBySeverity(summary.findings);
  const lines: string[] = [];
  lines.push(
    `localecheck: ${summary.locales.length + 1} locales, ${summary.keys} keys, ` +
      `${summary.findings.length} findings (${counts.error} errors, ${counts.warning} warnings)`,
  );
  for (const finding of summary.findings) {
    lines.push(`  ${finding.severity.toUpperCase().padEnd(7)} ${finding.rule}  ${finding.message}`);
  }
  if (summary.findings.length === 0) lines.push('  No findings.');
  return lines.join('\n');
}

export function formatMarkdown(summary: CheckSummary): string {
  const counts = countBySeverity(summary.findings);
  const lines: string[] = [];
  lines.push('# localecheck report', '');
  lines.push(`- Base locale: \`${summary.baseLocale}\``);
  lines.push(`- Locales checked: ${[summary.baseLocale, ...summary.locales].map((locale) => `\`${locale}\``).join(', ')}`);
  lines.push(`- Keys in base: ${summary.keys}`);
  lines.push(
    `- Findings: ${summary.findings.length} (${counts.error} errors, ${counts.warning} warnings, ${counts.info} info)`,
  );
  lines.push('');

  if (summary.findings.length === 0) {
    lines.push('No findings.');
    return lines.join('\n');
  }

  for (const severity of ['error', 'warning', 'info'] as const) {
    const group = summary.findings.filter((finding) => finding.severity === severity);
    if (group.length === 0) continue;
    lines.push(`## ${severity === 'error' ? 'Errors' : severity === 'warning' ? 'Warnings' : 'Info'} (${group.length})`, '');
    for (const finding of group) lines.push(`- \`${finding.rule}\` ${finding.message.replace(/\|/g, '\\|')}`);
    lines.push('');
  }

  return lines.join('\n');
}

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const locale = (a.locale ?? '').localeCompare(b.locale ?? '');
    if (locale !== 0) return locale;
    const key = (a.key ?? '').localeCompare(b.key ?? '');
    if (key !== 0) return key;
    return a.rule.localeCompare(b.rule);
  });
}
