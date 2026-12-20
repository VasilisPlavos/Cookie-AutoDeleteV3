const fs = require('fs');
const path = require('path');

const SAME_ON_PURPOSE = ['extensionName'];

const bare = (s) => s.toLowerCase().replace(/[\s\p{P}]+/gu, '');

function group(pairs) {
  const byKey = {};
  for (const [key, locale] of pairs) (byKey[key] ??= []).push(locale);
  return byKey;
}

function check({ en, locales, baseline }) {
  const keys = Object.keys(en);
  const all = Object.entries(locales);
  const where = (test) =>
    group(
      keys.flatMap((key) =>
        all
          .filter(([, messages]) => test(messages, key))
          .map(([locale]) => [key, locale]),
      ),
    );
  return {
    changed: keys
      .filter((key) => key in baseline && baseline[key] !== en[key].message)
      .map((key) => ({
        key,
        was: baseline[key],
        now: en[key].message,
        cosmetic: bare(baseline[key]) === bare(en[key].message),
      })),
    unrecorded: keys.filter((key) => !(key in baseline)),
    missing: where((messages, key) => !messages[key]),
    sameAsEnglish: where(
      (messages, key) =>
        !SAME_ON_PURPOSE.includes(key) &&
        messages[key]?.message === en[key].message,
    ),
    obsolete: group(
      all.flatMap(([locale, messages]) =>
        Object.keys(messages)
          .filter((key) => !en[key])
          .map((key) => [key, locale]),
      ),
    ),
  };
}

function accept(accepted, { en, locales, baseline }) {
  for (const key of accepted) {
    if (!en[key]) throw new Error(`${key}: not an English key`);
    const lacking = Object.keys(locales).filter((l) => !locales[l][key]);
    if (lacking.length)
      throw new Error(`${key}: missing in ${lacking.join(', ')}`);
  }
  return Object.fromEntries(
    Object.keys(en)
      .filter((key) => accepted.includes(key) || key in baseline)
      .map((key) => [
        key,
        accepted.includes(key) ? en[key].message : baseline[key],
      ]),
  );
}

function format(report, localeCount) {
  const names = (list) =>
    list.length === localeCount
      ? `all ${localeCount} locales`
      : list.join(', ');
  const section = (title, lines) =>
    [`## ${title} (${lines.length})`, ...lines].join('\n');
  const byKey = (map) =>
    Object.entries(map).map(([key, list]) => `${key}: ${names(list)}`);
  return [
    section(
      'English changed since the translations',
      report.changed.map(({ key, was, now, cosmetic }) =>
        [
          `${key}${cosmetic ? '  [only case/spacing/punctuation]' : ''}`,
          `  was: ${JSON.stringify(was)}`,
          `  now: ${JSON.stringify(now)}`,
        ].join('\n'),
      ),
    ),
    section('English keys not in the baseline', report.unrecorded),
    section('Missing translations', byKey(report.missing)),
    section('Identical to English', byKey(report.sameAsEnglish)),
    section('Keys English no longer has', byKey(report.obsolete)),
  ].join('\n\n');
}

function show(shown, { en, locales, baseline }) {
  const line = (label, text) =>
    `  ${label}: ${text === undefined ? 'MISSING' : JSON.stringify(text)}`;
  return shown
    .map((key) => {
      if (!en[key]) throw new Error(`${key}: not an English key`);
      return [
        key,
        ...(key in baseline && baseline[key] !== en[key].message
          ? [line('was', baseline[key])]
          : []),
        line('now', en[key].message),
        ...Object.entries(locales).map(([locale, messages]) =>
          line(locale, messages[key]?.message),
        ),
      ].join('\n');
    })
    .join('\n\n');
}

function run(argv, { localesDir, baselineFile }) {
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const readLocale = (l) => read(path.join(localesDir, l, 'messages.json'));
  const data = {
    en: readLocale('en'),
    locales: Object.fromEntries(
      fs
        .readdirSync(localesDir)
        .filter((l) => l !== 'en')
        .map((l) => [l, readLocale(l)]),
    ),
    baseline: read(baselineFile),
  };
  const [command, ...keys] = argv;
  if (!command)
    return format(check(data), Object.keys(data.locales).length);
  if (command === '--show' && keys.length) return show(keys, data);
  if (command !== '--accept' || !keys.length)
    throw new Error(
      `usage: check.js [--show key... | --accept key...], got ${argv.join(' ')}`,
    );
  fs.writeFileSync(
    baselineFile,
    JSON.stringify(accept(keys, data), null, 2) + '\n',
  );
  return `Recorded the current English for: ${keys.join(', ')}`;
}

module.exports = { check, accept, run };

if (require.main === module) {
  try {
    console.log(
      run(process.argv.slice(2), {
        localesDir: path.join(__dirname, '../../../extension/_locales'),
        baselineFile: path.join(__dirname, 'english-baseline.json'),
      }),
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
