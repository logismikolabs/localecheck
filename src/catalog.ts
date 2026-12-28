/** Flatten nested locale JSON into dot-separated keys with string values. */
export function flattenLocale(doc: unknown): Map<string, string> {
  const out = new Map<string, string>();

  const walk = (node: unknown, path: string[]): void => {
    if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
      if (path.length > 0) out.set(path.join('.'), String(node));
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, [...path, String(index)]));
      return;
    }
    if (typeof node === 'object' && node !== null) {
      for (const [key, child] of Object.entries(node)) walk(child, [...path, key]);
    }
  };

  walk(doc, []);
  return out;
}

function isIndex(part: string): boolean {
  return /^(0|[1-9]\d*)$/.test(part);
}

/** Rebuild nested objects and arrays from dot-separated flattened keys. */
export function unflattenLocale(flat: Map<string, string>): Record<string, unknown> {
  const root: Record<string, unknown> = {};

  for (const [key, value] of flat) {
    const parts = key.split('.');
    let node: Record<string, unknown> = root;

    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i]!;
      const nextIsIndex = isIndex(parts[i + 1]!);
      const current = node[part];
      if (nextIsIndex) {
        if (!Array.isArray(current)) node[part] = [];
      } else if (typeof current !== 'object' || current === null || Array.isArray(current)) {
        node[part] = {};
      }
      node = node[part] as Record<string, unknown>;
    }

    node[parts[parts.length - 1]!] = value;
  }

  return root;
}

export function sortNestedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => sortNestedKeys(item));
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortNestedKeys(record[key]);
    }
    return sorted;
  }
  return value;
}
