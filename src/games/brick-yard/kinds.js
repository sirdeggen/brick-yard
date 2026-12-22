/** Brick sizes on the yard grid. Mass is what the rigid bodies use. */

export const KINDS = {
  block: { w: 1, h: 1, mass: 1, name: 'Block' },
  beam: { w: 2, h: 1, mass: 1.5, name: 'Beam' },
  long: { w: 3, h: 1, mass: 2, name: 'Long beam' },
  plank: { w: 4, h: 1, mass: 2.4, name: 'Plank' },
  post: { w: 1, h: 2, mass: 1.4, name: 'Post' },
  arch: { w: 3, h: 2, mass: 2.2, name: 'Arch' },
  ramp: { w: 2, h: 1, mass: 1.3, name: 'Ramp' },
  wheel: { w: 1, h: 1, mass: 0.8, name: 'Wheel' },
};
