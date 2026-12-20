const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  check,
  accept,
  run,
} = require('../../.claude/skills/check-translations/check');

const messages = (entries) =>
  Object.fromEntries(
    Object.entries(entries).map(([key, message]) => [key, { message }]),
  );

describe('check', () => {
  const en = messages({ a: 'Keep Cache and Files', b: 'minute(s)', c: 'New' });
  const baseline = { a: 'Keep Cache', b: 'Minute(s)' };
  const locales = {
    de: messages({ a: 'Cache behalten', b: 'minute(s)', old: 'Alt' }),
    fr: messages({ a: 'Garder', b: 'minutes', c: 'Nouveau' }),
  };
  const report = check({ en, locales, baseline });

  it('lists keys whose English changed, marking cosmetic changes', () =>
    expect(report.changed).toEqual([
      {
        key: 'a',
        was: 'Keep Cache',
        now: 'Keep Cache and Files',
        cosmetic: false,
      },
      { key: 'b', was: 'Minute(s)', now: 'minute(s)', cosmetic: true },
    ]));
  it('lists English keys the baseline does not know', () =>
    expect(report.unrecorded).toEqual(['c']));
  it('lists missing translations', () =>
    expect(report.missing).toEqual({ c: ['de'] }));
  it('lists translations identical to English', () =>
    expect(report.sameAsEnglish).toEqual({ b: ['de'] }));
  it('lists keys that English no longer has', () =>
    expect(report.obsolete).toEqual({ old: ['de'] }));
});

describe('accept', () => {
  const en = messages({ a: 'A2', b: 'B2' });
  const locales = { de: messages({ a: 'x', b: 'y' }) };

  it('records the current English of the named keys only', () =>
    expect(
      accept(['a'], { en, locales, baseline: { b: 'B1', gone: 'G' } }),
    ).toEqual({ a: 'A2', b: 'B1' }));
  it('refuses a key that English does not have', () =>
    expect(() => accept(['nope'], { en, locales, baseline: {} })).toThrow(
      'nope',
    ));
  it('refuses a key that a locale lacks', () =>
    expect(() =>
      accept(['a'], { en, locales: { de: {} }, baseline: {} }),
    ).toThrow('de'));
});

describe('run', () => {
  let root;
  const write = (file, data) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), JSON.stringify(data));
  };
  const baselineFile = 'baseline.json';
  const exec = (...args) =>
    run(args, {
      localesDir: path.join(root, '_locales'),
      baselineFile: path.join(root, baselineFile),
    });

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-i18n-'));
    write('_locales/en/messages.json', messages({ a: 'New text' }));
    write('_locales/de/messages.json', messages({ a: 'Alter Text' }));
    write(baselineFile, { a: 'Old text' });
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('reports the old and new English', () => {
    const output = exec();
    expect(output).toContain('was: "Old text"');
    expect(output).toContain('now: "New text"');
  });
  it('stops reporting a key once accepted', () => {
    exec('--accept', 'a');
    expect(exec()).not.toContain('Old text');
  });
  it('shows a key in English, old and new, and in every locale', () => {
    const output = exec('--show', 'a');
    expect(output).toContain('was: "Old text"');
    expect(output).toContain('now: "New text"');
    expect(output).toContain('de: "Alter Text"');
  });
  it('rejects unknown arguments', () =>
    expect(() => exec('--acept', 'a')).toThrow('--acept'));
});
