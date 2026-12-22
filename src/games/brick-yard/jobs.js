/** Jobs, in the order a child meets them. Free build is always open beside them. */

export const GRID_W = 8;
export const GRID_H = 5;

const SOLID = [1, 1, 1, 1, 1, 1, 1, 1];

export const CHAPTERS = [
  { id: 'stacks', jobs: ['perch', 'lookout', 'house'] },
  { id: 'spans', jobs: ['bridge', 'garden', 'long-bridge'] },
  { id: 'machines', jobs: ['marble', 'wheels', 'crane'] },
];

export const JOBS = [
  {
    id: 'perch',
    chapter: 'stacks',
    friend: 'olivia',
    line: 'perch',
    kinds: ['block'],
    tray: { block: 4 },
    breeze: 0.4,
    ground: SOLID,
    goal: { type: 'height', n: 3 },
    hint: { base: 'base', support: 'base', goal: 'perch-higher' },
    sample: [
      { kind: 'block', x: 3, y: 0 },
      { kind: 'block', x: 3, y: 1 },
      { kind: 'block', x: 3, y: 2 },
    ],
  },
  {
    id: 'lookout',
    chapter: 'stacks',
    friend: 'hugh',
    line: 'lookout',
    kinds: ['block', 'beam', 'long'],
    tray: { block: 6, beam: 2, long: 1 },
    breeze: 1,
    ground: SOLID,
    goal: { type: 'height', n: 4 },
    hint: { base: 'base', support: 'base', goal: 'lookout-higher' },
    sample: [
      { kind: 'beam', x: 2, y: 0 },
      { kind: 'block', x: 2, y: 1 },
      { kind: 'block', x: 3, y: 1 },
      { kind: 'block', x: 2, y: 2 },
      { kind: 'block', x: 3, y: 2 },
      { kind: 'block', x: 2, y: 3 },
    ],
  },
  {
    id: 'house',
    chapter: 'stacks',
    friend: 'bella',
    line: 'house',
    kinds: ['block', 'beam', 'plank'],
    tray: { block: 4, beam: 2, plank: 1 },
    breeze: 0,
    ground: SOLID,
    goal: { type: 'shelter', room: [3, 4], roof: 1 },
    hint: { base: 'base', support: 'walls', goal: 'room' },
    sample: [
      { kind: 'block', x: 2, y: 0 },
      { kind: 'block', x: 5, y: 0 },
      { kind: 'plank', x: 2, y: 1 },
    ],
  },
  {
    id: 'bridge',
    chapter: 'spans',
    friend: 'daddy',
    line: 'bridge',
    kinds: ['block', 'beam', 'long'],
    tray: { block: 2, beam: 2, long: 1 },
    breeze: 0,
    ground: [1, 1, 1, 0, 1, 1, 1, 1],
    cart: { from: 0.4, to: 6.6 },
    goal: { type: 'cross' },
    hint: { base: 'base', support: 'span', goal: 'span', actor: 'span' },
    sample: [
      { kind: 'long', x: 2, y: 0 },
    ],
  },
  {
    id: 'garden',
    chapter: 'spans',
    friend: 'mia',
    line: 'garden',
    kinds: ['block', 'post', 'long', 'arch'],
    tray: { block: 2, post: 2, long: 1, arch: 1 },
    breeze: 0,
    ground: SOLID,
    goal: { type: 'opening', path: [3] },
    hint: { base: 'base', support: 'walls', goal: 'opening', actor: 'opening' },
    sample: [
      { kind: 'arch', x: 2, y: 0 },
    ],
  },
  {
    id: 'long-bridge',
    chapter: 'spans',
    friend: 'daddy',
    line: 'long-bridge',
    kinds: ['block', 'beam', 'long'],
    tray: { block: 2, beam: 2, long: 2 },
    breeze: 0,
    ground: [1, 1, 0, 1, 0, 1, 1, 1],
    cart: { from: 0.35, to: 6.5 },
    goal: { type: 'cross' },
    hint: { base: 'base', support: 'pier', goal: 'pier', actor: 'pier' },
    sample: [
      { kind: 'long', x: 1, y: 0 },
      { kind: 'long', x: 3, y: 0 },
    ],
  },
  {
    id: 'marble',
    chapter: 'machines',
    friend: 'luke',
    line: 'marble',
    kinds: ['block', 'beam', 'ramp'],
    tray: { block: 3, beam: 1, ramp: 3 },
    breeze: 0,
    ground: SOLID,
    fixed: [
      { id: 'pad-a', kind: 'block', x: 0, y: 0 },
      { id: 'pad-b', kind: 'block', x: 0, y: 1 },
    ],
    marble: { x: 0.45, y: 2, cup: 7.05 },
    goal: { type: 'marble' },
    hint: { base: 'base', support: 'slope', goal: 'slope', actor: 'slope' },
    sample: [
      { kind: 'ramp', x: 1, y: 0, turn: 0 },
    ],
  },
  {
    id: 'wheels',
    chapter: 'machines',
    friend: 'tristan',
    line: 'wheels',
    kinds: ['block', 'beam', 'long', 'wheel'],
    tray: { block: 2, beam: 1, long: 1, wheel: 2 },
    breeze: 0,
    ground: SOLID,
    wheels: { to: 6.2 },
    goal: { type: 'wheels' },
    hint: { base: 'base', support: 'wheels', goal: 'wheels', actor: 'wheels' },
    sample: [
      { kind: 'wheel', x: 2, y: 0 },
      { kind: 'wheel', x: 3, y: 0 },
      { kind: 'beam', x: 2, y: 1 },
    ],
  },
  {
    id: 'crane',
    chapter: 'machines',
    friend: 'mommy',
    line: 'crane',
    kinds: ['block', 'beam', 'long'],
    tray: { block: 3, beam: 1, long: 1 },
    breeze: 0,
    ground: SOLID,
    fixed: [
      { id: 'post', kind: 'post', x: 3, y: 0 },
    ],
    crane: { load: 2.2, limit: 1.7 },
    goal: { type: 'crane' },
    hint: { base: 'base', support: 'arm', goal: 'arm', actor: 'balance' },
    sample: [
      { kind: 'long', x: 2, y: 2 },
      { kind: 'block', x: 2, y: 3 },
      { kind: 'block', x: 2, y: 4 },
    ],
  },
];

export const FREE_JOB = {
  id: 'free',
  chapter: 'free',
  friend: 'audrey',
  line: 'free',
  kinds: ['block', 'beam', 'long', 'plank', 'post', 'arch', 'ramp', 'wheel'],
  tray: {},
  breeze: 0.45,
  ground: SOLID,
  goal: { type: 'free' },
  hint: { base: 'base', support: 'support', goal: 'free', actor: 'support' },
  sample: [],
};

export function jobById(id) {
  if (id === 'free') return FREE_JOB;
  return JOBS.find((job) => job.id === id) || null;
}

export function buildSample(job) {
  return (job?.sample || []).map((piece, index) => ({
    id: `s${index}`,
    turn: 0,
    ...piece,
  }));
}
