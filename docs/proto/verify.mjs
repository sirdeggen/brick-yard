// Verifies docs/DESIGN.md. Usage: node docs/proto/verify.mjs [path/to/DESIGN.md] [--search] [--slow]
// Also: every build puzzle declares minPieces, and the verifier searches all builds with fewer bricks to prove none meets the goals.
// Reads the fenced block "json puzzles" in section 4, checks every stored solution and trap with the reference rules,
// checks the cube puzzles, and lints the spoken lines of section 2 (at most 12 words, valid speaker).
import { readFileSync } from 'node:fs';
import { check } from './rules.mjs';
import { allSolutions, histogram, matches, countOf } from './cubes.mjs';
import { levels } from './search.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--')) || new URL('../DESIGN.md', import.meta.url).pathname;
const doc = readFileSync(file, 'utf8');
const m = doc.match(/```json puzzles\n([\s\S]*?)\n```/);
if (!m) { console.log('FAIL no ```json puzzles block'); process.exit(1); }
const puzzles = JSON.parse(m[1]);
let bad = 0; const fail = (msg) => { bad++; console.log('FAIL', msg); };

// ---- structure ----
const ids = new Set();
for (const p of puzzles) {
  if (ids.has(p.id)) fail(`duplicate id ${p.id}`); ids.add(p.id);
  if (!(p.difficulty >= 1 && p.difficulty <= 10)) fail(`${p.id}: difficulty`);
  if (!(p.chapter >= 1 && p.chapter <= 5)) fail(`${p.id}: chapter`);
  if (!p.idea) fail(`${p.id}: idea`);
  if (!(p.solutions && p.solutions.length)) fail(`${p.id}: no stored solution`);
  if (p.family === 'build') { if (p.grid.w > 10 || p.grid.h > 8) fail(`${p.id}: grid too big for 64 px cells`); }
}
console.log(`${puzzles.length} puzzles in ${new Set(puzzles.map((p) => p.chapter)).size} chapters`);
if (puzzles.length < 12) fail('fewer than 12 puzzles');

// ---- solutions and traps ----
for (const p of puzzles) {
  if (p.family === 'cubes') {
    const q = { ...p, views: p.views };
    p.solutions.forEach((h, i) => { if (!matches(q, h)) fail(`${p.id}: solution ${i} does not match the views and stock`); });
    for (const t of p.traps || []) { if (matches(q, t.layout)) fail(`${p.id}: trap "${t.name}" matches`); }
    const hist = histogram({ ...q, stock: null, count: null });
    const totals = Object.keys(hist).map(Number).sort((a, b) => a - b);
    const all = totals.reduce((s, k) => s + hist[k], 0);
    console.log(`${p.id.padEnd(12)} cubes: ${all} builds fit the drawings, totals ${totals[0]}..${totals.at(-1)}, ${hist[totals[0]]} at the fewest; stock ${p.stock}`);
    if (p.stock != null && p.stock < totals[0]) fail(`${p.id}: stock below the fewest possible`);
    continue;
  }
  p.solutions.forEach((s, i) => { const r = check(p, s); if (!r.ok) fail(`${p.id}: solution ${i} -> ${JSON.stringify(r)}`); });
  for (const t of p.traps || []) {
    const r = check(p, t.layout); const why = r.ok ? 'ok' : r.why;
    if (r.ok) fail(`${p.id}: trap "${t.name}" stands and meets the goals`);
    else if (t.fails && !why.startsWith(t.fails)) fail(`${p.id}: trap "${t.name}" fails as ${why}, expected ${t.fails}`);
  }
  if (p.start) { const r = check(p, p.start); if (r.ok) fail(`${p.id}: the start layout already passes`); }
  if (p.minPieces) { // no build with fewer bricks than declared may meet the goals: this catches bypasses the stored layouts cannot show
    const smallest = Math.min(...p.solutions.map((s) => s.length));
    if (smallest < p.minPieces) fail(`${p.id}: a stored solution uses ${smallest} bricks, below minPieces ${p.minPieces}`);
    if (p.minPieces > 1) {
      const rep = levels(p, p.minPieces - 1, { maxLevel: 250000 });
      const hit = rep.find((r) => r.ok.length);
      if (hit) fail(`${p.id}: ${hit.ok.length} build(s) of ${hit.k} bricks already meet the goals: ${JSON.stringify(hit.ok[0])}`);
      else if (rep.at(-1).truncated) console.log(`  note ${p.id}: minPieces checked only up to k=${rep.at(-1).k - 1} complete levels (search capped)`);
    }
  }
  console.log(`${p.id.padEnd(12)} D${String(p.difficulty).padEnd(2)} ${p.solutions.length} solutions, ${(p.traps || []).length} traps${p.start ? ', starts broken' : ''}${p.minPieces ? `, minPieces ${p.minPieces}` : ''}`);
}

// ---- story lint ----
const sec2 = doc.slice(doc.indexOf('## 2. Story bible'), doc.indexOf('## 3. Core interaction'));
const speakers = new Set(['narrator', 'audrey', 'mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke', 'tristan']);
let lines = 0;
for (const mm of sec2.matchAll(/^- ([A-Z0-9_]+) \(([a-z]+)\): (.+)$/gm)) {
  lines++; const [, key, who, text] = mm;
  if (!speakers.has(who)) fail(`line ${key}: speaker ${who}`);
  const words = text.trim().split(/\s+/).length; if (words > 12) fail(`line ${key}: ${words} words: ${text}`);
  if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(text)) fail(`line ${key}: emoji`);
}
console.log(`${lines} spoken lines linted`);
for (const p of puzzles) if (!sec2.includes(`**${p.id}** (`)) fail(`${p.id}: no story entry in section 2.5`);

// ---- optional searches that back numbers quoted in section 4 ----
if (args.includes('--search') || args.includes('--slow')) {
  const get = (id) => puzzles.find((p) => p.id === id);
  const run = (id, K) => { const t = Date.now(); const rep = levels(get(id), K, { maxLevel: 400000 }); console.log(`search ${id}: ${rep.map((r) => `k=${r.k}: ${r.ok.length} of ${r.layouts}`).join('; ')} (${Date.now() - t} ms)`); };
  run('perch', 4); run('house', 4); run('shelter', 4);
  if (args.includes('--slow')) { run('lookout', 5); run('seesaw', 4); }
}
console.log(bad ? `VERIFY FAILED (${bad})` : 'VERIFY OK');
process.exit(bad ? 1 : 0);
