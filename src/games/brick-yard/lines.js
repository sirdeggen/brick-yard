/** Short lines. The speaker can read whichever one the yard is on. */

export const LINES = {
  gate: 'Brick Yard. Audrey builds.',
  perch: 'Olivia wants a perch for the bluebird.',
  lookout: 'Hugh wants a tower tall enough to see over the fence.',
  house: 'Bella wants a little house for the hedgehog.',
  bridge: 'Daddy wants a bridge for the toy cart.',
  garden: 'Mia wants a gate the lamb can walk through.',
  'long-bridge': 'Daddy wants a longer bridge, with a stone in the middle.',
  marble: 'Luke wants a ramp for the marble.',
  wheels: 'Tristan wants wheels so the cart can roll.',
  crane: 'Mommy wants a crane that holds the bucket.',
  free: 'Build anything you like.',
  holds: 'It holds.',
  back: 'Back on the table.',
  later: 'This one comes later.',
  ready: 'The table is ready.',
  pins: 'Quiet pins, for builds that held.',
  strong: 'Strong Base. The tower stands on a wide foot.',
  builder: 'Bridge Builder. The cart crossed the creek.',
};

export const HINTS = {
  base: 'A wider base helps it stand.',
  support: 'A piece needs something under it.',
  'perch-higher': 'A little higher for the bluebird.',
  'lookout-higher': 'A little higher, and it reaches over the fence.',
  walls: 'Walls hold the roof up.',
  room: 'The hedgehog needs room under the roof.',
  span: 'Both ends need to rest on the banks.',
  pier: 'Each side needs to rest on the stone.',
  opening: 'The path stays open, with a piece above it.',
  slope: 'The marble needs a slope down to the cup.',
  wheels: 'Wheels go under the cart.',
  arm: 'The arm rests on the post.',
  balance: 'A weight on the other end keeps it steady.',
  free: 'The table is ready.',
};

export function hintLine(id) {
  return HINTS[id] || HINTS.support;
}
