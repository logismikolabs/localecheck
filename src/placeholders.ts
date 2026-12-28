const MUSTACHE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const SIMPLE = /^([a-zA-Z_][\w.-]*)$/;
const ICU = /^\s*([a-zA-Z_][\w.-]*)\s*,\s*(plural|select|selectordinal|number|date|time|list|duration|spellout|ordinal)\b/;
const PRINTF = /%(?:\d+\$)?[-+#0 ]*\d*(?:\.\d+)?[sdif]/g;

function closingBrace(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    const char = text[index];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function extractBraced(text: string, found: Set<string>): void {
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf('{', index);
    if (open === -1) return;
    const close = closingBrace(text, open);
    if (close === -1) return;
    const inner = text.slice(open + 1, close).trim();
    const simple = SIMPLE.exec(inner);
    if (simple) {
      found.add(`{${simple[1]}}`);
      index = close + 1;
      continue;
    }
    const icu = ICU.exec(inner);
    if (icu) {
      found.add(`{${icu[1]}}`);
      index = close + 1;
      continue;
    }
    index = open + 1;
  }
}

/**
 * Extract the interpolation placeholders used in a translated string.
 * Supports {{name}}, {name}, ICU argument names such as {count, plural, ...},
 * and printf-style %s / %1$s placeholders.
 * Returns a sorted, de-duplicated list so catalogs can be compared.
 */
export function extractPlaceholders(text: string): string[] {
  const found = new Set<string>();

  for (const match of text.matchAll(MUSTACHE)) {
    found.add(`{{${match[1]!.trim()}}}`);
  }

  const withoutMustache = text.replace(MUSTACHE, ' ');
  extractBraced(withoutMustache, found);
  for (const match of withoutMustache.matchAll(PRINTF)) {
    found.add(match[0]);
  }

  return [...found].sort();
}

export function samePlaceholders(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}
