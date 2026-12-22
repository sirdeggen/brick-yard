import { PUZZLES, byId, bySheet } from '../data/puzzles.js';

export const MENDS = ['mend-perch', 'mend-shelter', 'mend-bridge'];
export const isBuilt = (s, id) => Object.prototype.hasOwnProperty.call(s.built, id);
export const builtIds = (s) => PUZZLES.filter((p) => isBuilt(s, p.id)).map((p) => p.id);
export const sheetDone = (s, n) => bySheet(n).every((p) => isBuilt(s, p.id));

/** The jobs Rivet suggests: one, or an equal choice of two (sheet 2) or three (sheet 5). Never a lock. */
export function suggestions(s) {
  for (let n = 1; n <= 5; n++) {
    const open = bySheet(n).filter((p) => !isBuilt(s, p.id)); if (!open.length) continue;
    if (n === 2) {
      if (!isBuilt(s, 'shelter')) return ['shelter'];
      return open.map((p) => p.id);
    }
    if (n === 5) {
      const mends = MENDS.filter((id) => !isBuilt(s, id)); if (mends.length) return mends;
      return [open[0].id];
    }
    return [open[0].id];
  }
  return [];
}
export const sheetOf = (id) => byId(id)?.chapter ?? 1;
export const allBuilt = (s) => PUZZLES.every((p) => isBuilt(s, p.id));
export function resumeLabel(s) {
  const names = ['', 'Orchard Row', 'The bus stop', 'Willow Creek', 'Oak Hill', 'The big wind'];
  return `Sheet ${s.scene.sheet} . ${names[s.scene.sheet] || ''}`;
}
export const SHEET_NAMES = ['', 'ORCHARD ROW', 'THE BUS STOP', 'WILLOW CREEK', 'OAK HILL', 'ORCHARD ROW, NIGHT'];
export const SHEET_PLACE = ['', 'Orchard Row, dawn', 'The bus stop, rain', 'Willow Creek, noon', 'Oak Hill, dusk', 'Orchard Row, night wind'];
