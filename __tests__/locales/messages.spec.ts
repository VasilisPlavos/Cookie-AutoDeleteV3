import * as fs from 'fs';
import * as path from 'path';

const dir = path.join(__dirname, '../../extension/_locales');
const read = (l: string) =>
  JSON.parse(fs.readFileSync(path.join(dir, l, 'messages.json'), 'utf8'));
const en = read('en');
const locales = fs.readdirSync(dir).filter((l) => l !== 'en');
const positional = (s: string) => (s.match(/\$[1-9]/g) ?? []).sort();
const named = (s: string) =>
  (s.match(/\$[A-Za-z0-9_@]+\$/g) ?? []).map((n) =>
    n.slice(1, -1).toLowerCase(),
  );
const blocks = (p: Record<string, { content: string }> = {}) =>
  Object.entries(p)
    .map(([n, v]) => [n.toLowerCase(), v.content])
    .sort();
// Existing translations that write the product name out instead of $CAD$.
const OMITS_CAD = ['cs', 'pt_BR', 'vi'];
const unique = (names: string[]) => String([...new Set(names)].sort());

describe.each(locales)('%s', (locale) => {
  const messages = read(locale);
  it('has every English key', () =>
    expect(Object.keys(en).filter((key) => !messages[key])).toEqual([]));
  it('has no empty message', () =>
    expect(
      Object.keys(messages).filter((key) => !messages[key].message.trim()),
    ).toEqual([]));
  it('keeps the placeholders', () => {
    const broken = Object.keys(en).filter((key) => {
      if (!messages[key]) return false;
      const { message, placeholders } = messages[key];
      const defined = blocks(placeholders).map(([n]) => n);
      const used = named(message);
      const expected = named(en[key].message);
      const usesThem =
        key === 'settingsText' && OMITS_CAD.includes(locale)
          ? used.every((n) => expected.includes(n))
          : unique(used) === unique(expected);
      return !(
        String(positional(message)) === String(positional(en[key].message)) &&
        JSON.stringify(blocks(placeholders)) ===
          JSON.stringify(blocks(en[key].placeholders)) &&
        used.every((n) => defined.includes(n)) &&
        usesThem
      );
    });
    expect(broken).toEqual([]);
  });
  it('fits the store limits', () => {
    expect(messages.extensionName.message.length).toBeLessThanOrEqual(75);
    expect(messages.extensionDescription.message.length).toBeLessThanOrEqual(
      132,
    );
  });
});

const CLEANUP_LABELS = [
  'cache',
  'indexedDB',
  'localStorage',
  'pluginData',
  'serviceWorkers',
  'fileSystems',
].map((type) => `${type}CleanupText`);

describe.each(['en', ...locales])('%s cleanup options', (locale) => {
  it('have distinct labels', () => {
    const messages = read(locale);
    const labels = CLEANUP_LABELS.map((key) => messages[key].message);
    expect(new Set(labels).size).toBe(labels.length);
  });
});
