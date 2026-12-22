import { meta } from './brick-yard/meta.js';

export const games = [
  { ...meta, load: () => import('./brick-yard/game.js') },
];
