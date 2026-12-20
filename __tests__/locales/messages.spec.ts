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
// Over Chrome's 132-character limit before this test existed.
const LONG_DESCRIPTION = [
  'bg',
  'de',
  'fi',
  'fr',
  'it',
  'nl',
  'no',
  'pt_PT',
  'tr',
];

describe.each(locales)('%s', (locale) => {
  const messages = read(locale);
  it('has every English key', () =>
    expect(Object.keys(en).filter((key) => !messages[key])).toEqual([]));
  it('keeps the placeholders', () => {
    const broken = Object.keys(en).filter((key) => {
      if (!messages[key]) return false;
      const { message, placeholders } = messages[key];
      const defined = blocks(placeholders).map(([n]) => n);
      return !(
        String(positional(message)) === String(positional(en[key].message)) &&
        JSON.stringify(blocks(placeholders)) ===
          JSON.stringify(blocks(en[key].placeholders)) &&
        named(message).every(
          (n) => named(en[key].message).includes(n) && defined.includes(n),
        )
      );
    });
    expect(broken).toEqual([]);
  });
  it('fits the store limits', () => {
    expect(messages.extensionName.message.length).toBeLessThanOrEqual(75);
    if (!LONG_DESCRIPTION.includes(locale))
      expect(messages.extensionDescription.message.length).toBeLessThanOrEqual(
        132,
      );
  });
});
