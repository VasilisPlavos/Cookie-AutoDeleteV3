---
name: check-translations
description: Use when asked whether the extension's translations (extension/_locales) are up to date or what needs translating, after English strings changed, or for the periodic i18n check.
---

# Check translations

`english-baseline.json`, next to this file, holds for each key the English that **every** locale is
known to cover. A key whose English differs from it may be stale somewhere. The script compares the
two; judging the translations is your job.

A check only reads. Edit locales or the baseline only after the maintainer agrees to your report.

## Check

```bash
node .claude/skills/check-translations/check.js
node .claude/skills/check-translations/check.js --show <key> [<key>...]
npm test -- __tests__/locales
```

The first lists what differs, `--show` prints a key's old and new English next to every locale, and
the Jest run covers placeholders, empty messages and store limits. Without `node_modules`, report
it as not run.

Run `--show` for **every** key under "English changed", cosmetic ones too, a few keys per call so
the output is not cut off, and read all locales. A
change that looks small in English ("Firefox's" dropped) is exactly what some locales still carry,
and a sample misses it.

Where new English says what the extension does, confirm it in `src/` first. If the code does
something else, the English needs fixing before anyone translates it.

## Report

| Key | English change | Verdict |
|---|---|---|
| one row per key under "English changed", none merged into "the rest" | old → new | `update: <locales>`, `all covered` or `held: <why the English needs a decision>` |

`update` means a locale says something else than the current English or lacks something it gained,
whether or not this change caused it. A difference of case or spacing alone is covered.

Then:
- missing translations, and texts identical to English that are not names or technical terms;
- keys English no longer has (`enableNewVersionPopup` is kept on purpose);
- anything wrong with the English itself;
- what was not checked: a clean result means no translation is older than its English, not that
  the translations are correct. Offer a meaning review, starting with strings about deleting data
  (`setup*`, `*Warning`, `*CleanupText`, `keep*`).

## Update, once agreed

- Change only the affected messages. Keep `$1`, `$name$` and `placeholders` as in `en`, key order as
  the file has it, 2-space indent, UTF-8 without BOM or `\u` escapes, LF.
- Use the locale's own words for whitelist, greylist, expression and clean, and its formal or
  informal address.
- A new key goes where it sits in `en`, with `description` and `placeholders` copied from there.
- Run `npm test -- __tests__/locales`, and check that `git diff --stat` shows only the expected lines.

## Record

```bash
node .claude/skills/check-translations/check.js --accept <key> [<key>...]
```

Accept a key only when all its locales are `all covered`, either already or after your update. A key
left for later stays out, so the next check reports it again. Commit the baseline together with the
locale changes. New English keys are recorded the same way.
