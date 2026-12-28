const ACCENTS: Record<string, string> = {
  a: 'åå',
  b: 'ƀ',
  c: 'ç',
  d: 'ð',
  e: 'éé',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'îî',
  j: 'ĵ',
  k: 'ķ',
  l: 'ļ',
  m: 'ɱ',
  n: 'ñ',
  o: 'öö',
  p: 'þ',
  q: 'ʠ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'ûû',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ýý',
  z: 'ž',
};

const PLACEHOLDER = /\{\{[^{}]*\}\}|\{[a-zA-Z_][\w.-]*\}|%(?:\d+\$)?[-+#0 ]*\d*(?:\.\d+)?[sdif]/g;

/**
 * Accent every letter, expand vowels to make strings longer, and wrap the
 * result in ⟦ ⟧. Placeholders are left untouched so the string still
 * interpolates in a pseudo locale used to test layout overflow.
 */
export function pseudoLocalize(text: string): string {
  if (text.trim() === '') return text;

  const protectedValues: string[] = [];
  const withSentinels = text.replace(PLACEHOLDER, (match) => {
    protectedValues.push(match);
    return `\u0000${protectedValues.length - 1}\u0000`;
  });

  let out = '';
  for (const char of withSentinels) {
    const lower = char.toLowerCase();
    const mapped = ACCENTS[lower];
    if (mapped) {
      out += char === lower ? mapped : mapped.toUpperCase();
    } else {
      out += char;
    }
  }

  const restored = out.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => protectedValues[Number(index)] ?? '');
  return `⟦${restored}⟧`;
}

/** Pseudo-localize every value in a flattened catalog. */
export function pseudoCatalog(catalog: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of catalog) out.set(key, pseudoLocalize(value));
  return out;
}
