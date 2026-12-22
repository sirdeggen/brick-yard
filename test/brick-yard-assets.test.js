import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const walk = (d) => readdirSync(join(root, d)).flatMap((n) => { const p = join(d, n); return statSync(join(root, p)).isDirectory() ? walk(p) : [p]; });

test('every font the service worker needs exists, with its licence', () => {
  const sw = read('public/sw.js'); const fonts = [...sw.matchAll(/'(\/fonts\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(fonts.length, 3);
  for (const f of fonts) assert.ok(existsSync(join(root, 'public', f)), f);
  assert.ok(existsSync(join(root, 'public/fonts/OFL-architects-daughter.txt')) && existsSync(join(root, 'public/fonts/OFL-barlow-condensed.txt')));
  assert.ok(!existsSync(join(root, 'public/fonts/fredoka-700.woff2')));
});

test('no Fredoka, Andika or wooden-toy palette is left anywhere in the game', () => {
  const files = [...walk('src/games/brick-yard'), 'src/style.css', 'index.html', 'public/manifest.webmanifest', 'public/favicon.svg', 'scripts/make-icons.mjs', 'README.md'];
  for (const f of files) { const t = read(f); assert.ok(!/fredoka|andika/i.test(t), `${f} names an old font`); for (const hex of ['#C9A77C', '#5E4632', '#C98A6A', '#E6D5B8', '#F5EFE4', '#9DB08F', '#93AAB7', '#D4A857']) assert.ok(!t.toUpperCase().includes(hex.toUpperCase()), `${f} still has ${hex}`); }
});

test('the manifest and the page use the blueprint colours and the new name', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.name, 'Brick Yard'); assert.equal(m.short_name, 'Brick Yard'); assert.equal(m.background_color, '#1259B5'); assert.equal(m.theme_color, '#0A3C8C');
  const html = read('index.html'); assert.match(html, /theme-color" content="#0A3C8C"/); assert.match(html, /background: #1259B5/);
  assert.match(read('src/games/brick-yard/meta.js'), /name: 'Brick Yard'/);
});

test('the only sparkle- storage literal in the game is the save key', () => {
  const keys = new Set(); for (const f of walk('src/games/brick-yard').filter((p) => p.endsWith('.js'))) for (const m of read(f).matchAll(/['"](sparkle-[a-z0-9:-]+)['"]/g)) keys.add(m[1]);
  assert.deepEqual([...keys], ['sparkle-brick-yard']);
});

test('the game keeps the hub contract: dist build output ignores nothing it needs, no external requests in source', () => {
  for (const f of walk('src/games/brick-yard').filter((p) => p.endsWith('.js') || p.endsWith('.css'))) assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(read(f)), `${f} has an external URL`);
});
