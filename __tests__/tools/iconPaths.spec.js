const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const walk = (dir) =>
  fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );

const literal = [
  ...walk('src'),
  'extension/manifest.json',
  'extension/settings/settings.html',
].flatMap((file) => read(file).match(/icons\/[\w-]+\.png/g) || []);

// BrowserActionService builds these from a suffix, so no literal names them.
const composed = ['', '_greyscale', '_red', '_yellow'].map(
  (suffix) => `icons/icon_48${suffix}.png`,
);

const pngSize = (file) => {
  const header = fs.readFileSync(path.join(root, 'extension', file));
  return [header.readUInt32BE(16), header.readUInt32BE(20)];
};

describe('extension icons', () => {
  it.each([...new Set([...literal, ...composed])])('%s exists', (icon) =>
    expect(fs.existsSync(path.join(root, 'extension', icon))).toBe(true),
  );

  it.each(
    fs
      .readdirSync(path.join(root, 'extension/icons'))
      .filter((name) => /^icon_\d+/.test(name)),
  )('%s is as large as its name says', (name) => {
    const size = Number(name.match(/^icon_(\d+)/)[1]);
    expect(pngSize(`icons/${name}`)).toEqual([size, size]);
  });
});
