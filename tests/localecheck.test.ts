import { describe, expect, it } from 'vitest';
import { flattenLocale, sortNestedKeys, unflattenLocale } from '../src/catalog.js';
import { checkBaseLocale, compareLocales } from '../src/compare.js';
import { extractPlaceholders, samePlaceholders } from '../src/placeholders.js';
import { pseudoCatalog, pseudoLocalize } from '../src/pseudo.js';
import { formatMarkdown, formatText, hasFindingAtOrAbove } from '../src/report.js';
import { checkSourceKeys, extractSourceKeys } from '../src/source.js';

const baseDoc = {
  nav: { home: 'Home', signIn: 'Sign in' },
  cart: { items: 'You have {count} items' },
  greet: 'Hello, {{name}}!',
  file: { copied: '%d files copied' },
  steps: ['Step one', 'Step two'],
};

function baseCatalog(): Map<string, string> {
  return flattenLocale(baseDoc);
}

describe('catalogs', () => {
  it('flattens nested objects and arrays', () => {
    const flat = baseCatalog();
    expect(flat.get('nav.home')).toBe('Home');
    expect(flat.get('steps.0')).toBe('Step one');
    expect(flat.size).toBe(7);
  });

  it('round-trips nested objects and arrays', () => {
    expect(unflattenLocale(baseCatalog())).toEqual(baseDoc);
    const sorted = sortNestedKeys({ b: 1, a: { d: 2, c: 3 } }) as Record<string, unknown>;
    expect(Object.keys(sorted)).toEqual(['a', 'b']);
    expect(Object.keys(sorted.a as Record<string, unknown>)).toEqual(['c', 'd']);
  });
});

describe('placeholders', () => {
  it('extracts mustache, brace and printf placeholders', () => {
    expect(extractPlaceholders('Hello {{name}}, you have {count} new items (%d)')).toEqual(['%d', '{count}', '{{name}}']);
    expect(extractPlaceholders('%1$s moved to %2$s')).toEqual(['%1$s', '%2$s']);
  });

  it('ignores braces that are not placeholder names', () => {
    expect(extractPlaceholders('Use {braces} carefully')).toEqual(['{braces}']);
    expect(extractPlaceholders('JSON { "a": 1 }')).toEqual([]);
  });

  it('compares placeholder lists', () => {
    expect(samePlaceholders(['{a}', '{b}'], ['{a}', '{b}'])).toBe(true);
    expect(samePlaceholders(['{a}'], ['{b}'])).toBe(false);
  });

  it('recognises ICU plural and select argument names', () => {
    expect(extractPlaceholders('{count, plural, one {# book} other {# books}}')).toEqual(['{count}']);
    expect(extractPlaceholders('{gender, select, female {She} other {They}}')).toEqual(['{gender}']);
    expect(extractPlaceholders('Hi {name}, {count, plural, one {# item} other {# items}} for {team}')).toEqual([
      '{count}',
      '{name}',
      '{team}',
    ]);
    expect(
      samePlaceholders(
        extractPlaceholders('{count, plural, one {# item} other {# items}}'),
        extractPlaceholders('{total, plural, one {# item} other {# items}}'),
      ),
    ).toBe(false);
  });
});

describe('comparison', () => {
  it('accepts a complete translation with the same placeholders', () => {
    const base = baseCatalog();
    const target = flattenLocale({
      nav: { home: 'Inicio', signIn: 'Iniciar sesión' },
      cart: { items: 'Tienes {count} artículos' },
      greet: 'Hola, {{name}}!',
      file: { copied: '%d archivos copiados' },
      steps: ['Paso uno', 'Paso dos'],
    });
    expect(compareLocales('en', base, 'es', target)).toEqual([]);
  });

  it('reports missing keys, placeholder mismatches, empty values, extras and untranslated strings', () => {
    const base = baseCatalog();
    const target = flattenLocale({
      nav: { home: 'Inicio', signIn: 'Sign in' },
      cart: { items: 'Tienes {n} artículos' },
      greet: '',
      file: { copied: '%d archivos copiados', extra: 'Sobrante' },
    });
    const findings = compareLocales('en', base, 'es', target);
    const rules = findings.map((finding) => finding.rule).sort();
    expect(rules).toContain('missing-key');
    expect(rules).toContain('placeholder-mismatch');
    expect(rules).toContain('empty-value');
    expect(rules).toContain('extra-key');
    expect(rules).toContain('untranslated');
    expect(findings.find((finding) => finding.rule === 'untranslated')?.key).toBe('nav.signIn');
    expect(hasFindingAtOrAbove(findings, 'error')).toBe(true);
  });

  it('can skip the untranslated warning', () => {
    const base = flattenLocale({ title: 'Hello' });
    const findings = compareLocales('en', base, 'fr', flattenLocale({ title: 'Hello' }), { flagUntranslated: false });
    expect(findings).toEqual([]);
  });

  it('reports empty values in the base locale', () => {
    const findings = checkBaseLocale('en', flattenLocale({ title: ' ' }));
    expect(findings[0]?.rule).toBe('empty-value');
  });
});

describe('source keys', () => {
  it('extracts t() and member t() calls', () => {
    const keys = extractSourceKeys(
      "const a = t('nav.home'); const b = i18n.t(\"cart.items\"); const c = $t(`greet`); const d = t(variable);",
    );
    expect([...keys].sort()).toEqual(['cart.items', 'greet', 'nav.home']);
  });

  it('reports unknown keys and optionally unused keys', () => {
    const base = baseCatalog();
    const used = extractSourceKeys("t('nav.home'); t('nav.unknown');");
    const findings = checkSourceKeys('en', base, used, { flagUnused: true });
    expect(findings.some((finding) => finding.rule === 'unknown-key' && finding.key === 'nav.unknown')).toBe(true);
    expect(findings.some((finding) => finding.rule === 'unused-key' && finding.key === 'greet')).toBe(true);
    expect(findings.some((finding) => finding.rule === 'unused-key' && finding.key === 'nav.home')).toBe(false);
  });
});

describe('pseudo-localisation', () => {
  it('accents letters, preserves placeholders and lengthens the string', () => {
    const source = 'Hello {name}, you have %d new messages';
    const pseudo = pseudoLocalize(source);
    expect(pseudo.startsWith('⟦')).toBe(true);
    expect(pseudo.endsWith('⟧')).toBe(true);
    expect(pseudo).toContain('{name}');
    expect(pseudo).toContain('%d');
    expect(pseudo).not.toContain('Hello');
    expect(pseudo.length).toBeGreaterThan(source.length);
  });

  it('transforms every value in a catalog and leaves empty strings alone', () => {
    const pseudo = pseudoCatalog(flattenLocale({ a: 'Hello', b: ' ' }));
    expect(pseudo.get('a')).toContain('⟦');
    expect(pseudo.get('b')).toBe(' ');
    expect(pseudo.size).toBe(2);
  });
});

describe('reports', () => {
  it('renders findings as text and markdown', () => {
    const base = baseCatalog();
    const findings = compareLocales('en', base, 'fr', flattenLocale({ nav: { home: 'Accueil' } }));
    const summary = { baseLocale: 'en', locales: ['fr'], keys: base.size, findings };

    expect(formatText(summary)).toContain('missing-key');
    const markdown = formatMarkdown(summary);
    expect(markdown).toContain('# localecheck report');
    expect(markdown).toContain('## Errors');
    expect(markdown).toContain('`missing-key`');
  });
});
