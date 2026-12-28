export type Severity = 'error' | 'warning' | 'info';

export interface Finding {
  rule: string;
  severity: Severity;
  message: string;
  locale?: string;
  key?: string;
}

export interface CheckSummary {
  baseLocale: string;
  locales: string[];
  keys: number;
  findings: Finding[];
}
