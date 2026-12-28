const MUSTACHE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const SINGLE = /\{([a-zA-Z_][\w.-]*)\}/g;
const PRINTF = /%(?:\d+\$)?[-+#0 ]*\d*(?:\.\d+)?[sdif]/g;

/**
 * Extract the interpolation placeholders used in a translated string.
 * Supports {{name}}, {name}, and printf-style %s / %1$s placeholders.
 * Returns a sorted, de-duplicated list so catalogs can be compared.
 */
export function extractPlaceholders(text: string): string[] {
  const found = new Set<string>();

  for (const match of text.matchAll(MUSTACHE)) {
    found.add(`{{${match[1]!.trim()}}}`);
  }

  const withoutMustache = text.replace(MUSTACHE, ' ');
  for (const match of withoutMustache.matchAll(SINGLE)) {
    found.add(`{${match[1]!}}`);
  }

  const withoutBraces = withoutMustache.replace(SINGLE, ' ');
  for (const match of withoutBraces.matchAll(PRINTF)) {
    found.add(match[0]);
  }

  return [...found].sort();
}

export function samePlaceholders(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}
