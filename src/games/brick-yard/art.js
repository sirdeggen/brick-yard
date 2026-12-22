const INK = '#5E4632';

function svg(body, box = '0 0 64 64', extra = '') {
  return `<svg viewBox="${box}" ${extra} aria-hidden="true">${body}</svg>`;
}

export const HOME = svg(`
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 28 V52 H46 V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
`);

export const SPEAKER = svg(`
  <path d="M14 24 H26 L40 14 V50 L26 40 H14 Z" fill="#E6D5B8" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
  <path d="M46 24 Q54 32 46 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
`);

export const CARDS = svg(`
  <rect x="14" y="16" width="28" height="34" rx="4" fill="#E6D5B8" stroke="${INK}" stroke-width="3"/>
  <rect x="24" y="12" width="28" height="34" rx="4" fill="#F5EFE4" stroke="${INK}" stroke-width="3"/>
  <path d="M30 24 H46 M30 32 H42" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
`);

export const PIN = svg(`
  <circle cx="32" cy="26" r="12" fill="#E6D5B8" stroke="${INK}" stroke-width="3"/>
  <path d="M32 38 V54" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
`);

export const TRY = svg(`
  <rect x="8" y="34" width="34" height="10" rx="2" fill="#C9A77C" stroke="${INK}" stroke-width="3"/>
  <circle cx="16" cy="48" r="6" fill="#5E4632"/>
  <circle cx="34" cy="48" r="6" fill="#5E4632"/>
  <circle cx="16" cy="48" r="2.4" fill="#E6D5B8"/>
  <circle cx="34" cy="48" r="2.4" fill="#E6D5B8"/>
  <path d="M44 28 H58" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  <path d="M50 20 L58 28 L50 36" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
`);

export const BACK = svg(`
  <rect x="18" y="16" width="34" height="22" rx="4" fill="#E6D5B8" stroke="${INK}" stroke-width="3"/>
  <rect x="24" y="28" width="12" height="10" rx="2" fill="#C98A6A" stroke="${INK}" stroke-width="2.4"/>
  <rect x="38" y="30" width="10" height="8" rx="2" fill="#C9A77C" stroke="${INK}" stroke-width="2.4"/>
  <path d="M14 44 H50" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
`);

export const CLEAR = svg(`
  <path d="M12 46 H52" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  <rect x="18" y="30" width="12" height="12" rx="2" fill="#C98A6A" stroke="${INK}" stroke-width="2.6"/>
  <rect x="34" y="34" width="14" height="8" rx="2" fill="#C9A77C" stroke="${INK}" stroke-width="2.6"/>
  <path d="M40 12 Q50 18 46 28 M46 28 L40 24 M46 28 L50 22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
`);

export const NEXT = svg(`
  <path d="M16 32 H46" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  <path d="M36 18 L50 32 L36 46" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
`);

const FILL = {
  block: '#C98A6A',
  beam: '#C9A77C',
  long: '#E6D5B8',
  plank: '#9DB08F',
  post: '#93AAB7',
  arch: '#C9A77C',
  ramp: '#D4A857',
  wheel: '#5E4632',
};

function toyBlock(x, y, w, h, fill) {
  const r = Math.min(6, h / 3, w / 3);
  const lip = Math.max(4, h * 0.22);
  return `
    <rect x="${x + 1}" y="${y + 3}" width="${w}" height="${h}" rx="${r}" fill="${INK}" opacity="0.14"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${lip}" rx="${r}" fill="#ffffff" opacity="0.38"/>
    <path d="M${x + 3} ${y + h * 0.48} H${x + w - 4}" stroke="${INK}" stroke-opacity="0.22" stroke-width="1.3"/>
    <path d="M${x + 4} ${y + h * 0.68} H${x + w - 6}" stroke="${INK}" stroke-opacity="0.16" stroke-width="1.1"/>
    <rect x="${x + w - Math.min(7, w * 0.2)}" y="${y + 2}" width="${Math.min(6, w * 0.16)}" height="${h - 4}" rx="2" fill="${INK}" opacity="0.12"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${INK}" stroke-width="2.2"/>
  `;
}

/** A tray-sized picture of one brick. */
export function brickIcon(kind, turn = 0) {
  const fill = FILL[kind] || FILL.block;
  if (kind === 'wheel') {
    return svg(`
      <circle cx="33" cy="34" r="16" fill="${INK}" opacity="0.12"/>
      <circle cx="32" cy="32" r="16" fill="${fill}"/>
      <circle cx="32" cy="32" r="11" fill="none" stroke="#E6D5B8" stroke-width="2.4"/>
      <path d="M32 22 V42 M22 32 H42" stroke="#E6D5B8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="5" fill="#E6D5B8" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="27" cy="27" r="3" fill="#ffffff" opacity="0.4"/>
      <circle cx="32" cy="32" r="16" fill="none" stroke="${INK}" stroke-width="2.4"/>
    `);
  }
  if (kind === 'ramp') {
    const points = turn === 1 ? '14,46 50,46 50,18 14,38' : '14,46 50,46 50,38 14,18';
    return svg(`
      <polygon points="${points}" fill="${fill}"/>
      <path d="${turn === 1 ? 'M18 36 H46' : 'M18 22 H46'}" stroke="#ffffff" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
      <polygon points="${points}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    `);
  }
  if (kind === 'arch') {
    return svg(`
      ${toyBlock(14, 30, 12, 18, fill)}
      ${toyBlock(38, 30, 12, 18, fill)}
      ${toyBlock(14, 16, 36, 16, fill)}
    `);
  }
  if (kind === 'post') return svg(toyBlock(24, 12, 16, 38, fill));
  const wide = kind === 'long' || kind === 'plank' || kind === 'beam';
  const w = kind === 'plank' ? 46 : kind === 'long' ? 42 : kind === 'beam' ? 36 : 22;
  const x = (64 - w) / 2;
  return svg(toyBlock(x, wide ? 24 : 16, w, wide ? 16 : 28, fill));
}

function miniBlocks(body) {
  return svg(body, '0 0 160 150');
}

/** The picture on a job card. A neighbor's request, with no words. */
export function cardSvg(id) {
  if (id === 'perch') {
    return miniBlocks(`
      ${toyBlock(58, 108, 28, 22, '#C98A6A')}
      ${toyBlock(58, 84, 28, 22, '#C98A6A')}
      ${toyBlock(58, 60, 28, 22, '#C98A6A')}
      <circle cx="108" cy="58" r="12" fill="#93AAB7" stroke="${INK}" stroke-width="2.4"/>
      <path d="M118 58 L132 52 L132 64 Z" fill="#D4A857" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    `);
  }
  if (id === 'lookout') {
    return miniBlocks(`
      <path d="M18 78 H142" stroke="${INK}" stroke-width="3" stroke-dasharray="6 6" stroke-linecap="round"/>
      ${toyBlock(36, 96, 52, 16, '#C9A77C')}
      ${toyBlock(44, 74, 18, 20, '#C98A6A')}
      ${toyBlock(62, 74, 18, 20, '#C98A6A')}
      ${toyBlock(50, 52, 18, 20, '#E6D5B8')}
    `);
  }
  if (id === 'house') {
    return miniBlocks(`
      ${toyBlock(28, 96, 22, 28, '#C98A6A')}
      ${toyBlock(110, 96, 22, 28, '#C98A6A')}
      ${toyBlock(28, 74, 104, 22, '#9DB08F')}
      <ellipse cx="80" cy="114" rx="16" ry="9" fill="#C9A77C" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="90" cy="112" r="4" fill="#C98A6A" stroke="${INK}" stroke-width="1.6"/>
    `);
  }
  if (id === 'bridge') {
    return miniBlocks(`
      ${toyBlock(18, 100, 36, 18, '#C9A77C')}
      ${toyBlock(106, 100, 36, 18, '#C9A77C')}
      <path d="M48 118 Q80 96 112 118" fill="#93AAB7"/>
      ${toyBlock(40, 86, 80, 16, '#E6D5B8')}
      ${toyBlock(62, 68, 28, 16, '#C98A6A')}
      <circle cx="68" cy="100" r="6" fill="#5E4632"/>
      <circle cx="84" cy="100" r="6" fill="#5E4632"/>
    `);
  }
  if (id === 'garden') {
    return miniBlocks(`
      ${toyBlock(36, 78, 22, 46, '#C9A77C')}
      ${toyBlock(102, 78, 22, 46, '#C9A77C')}
      ${toyBlock(36, 58, 88, 22, '#C9A77C')}
      <ellipse cx="80" cy="116" rx="12" ry="8" fill="#E6D5B8" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="80" cy="106" r="7" fill="#F2D0B1" stroke="${INK}" stroke-width="2"/>
    `);
  }
  if (id === 'long-bridge') {
    return miniBlocks(`
      ${toyBlock(14, 104, 28, 16, '#C9A77C')}
      ${toyBlock(118, 104, 28, 16, '#C9A77C')}
      <circle cx="80" cy="116" r="12" fill="#E6D5B8" stroke="${INK}" stroke-width="2.4"/>
      <path d="M36 112 Q56 96 70 112" fill="#93AAB7"/>
      <path d="M90 112 Q108 96 124 112" fill="#93AAB7"/>
      ${toyBlock(22, 84, 58, 14, '#E6D5B8')}
      ${toyBlock(80, 84, 58, 14, '#E6D5B8')}
    `);
  }
  if (id === 'marble') {
    return miniBlocks(`
      ${toyBlock(22, 48, 24, 70, '#E6D5B8')}
      <polygon points="46,96 118,118 118,132 46,118" fill="#D4A857" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="40" cy="40" r="12" fill="#D4A857" stroke="${INK}" stroke-width="2.4"/>
      <path d="M124 108 H146 V132 H124 Z" fill="none" stroke="${INK}" stroke-width="3"/>
    `);
  }
  if (id === 'wheels') {
    return miniBlocks(`
      ${toyBlock(36, 70, 78, 22, '#C9A77C')}
      <circle cx="54" cy="104" r="16" fill="#5E4632" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="96" cy="104" r="16" fill="#5E4632" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="54" cy="104" r="6" fill="#E6D5B8"/>
      <circle cx="96" cy="104" r="6" fill="#E6D5B8"/>
    `);
  }
  if (id === 'crane') {
    return miniBlocks(`
      ${toyBlock(70, 70, 18, 58, '#93AAB7')}
      ${toyBlock(28, 58, 104, 16, '#E6D5B8')}
      ${toyBlock(36, 34, 18, 18, '#C98A6A')}
      <path d="M112 74 V108" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M100 108 H124 L118 126 H106 Z" fill="#C98A6A" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    `);
  }
  return miniBlocks(`
    ${toyBlock(28, 96, 104, 18, '#C9A77C')}
    ${toyBlock(40, 68, 28, 26, '#C98A6A')}
    ${toyBlock(72, 76, 46, 18, '#E6D5B8')}
    <polygon points="48,64 78,64 78,50 48,36" fill="#D4A857" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="118" cy="112" r="12" fill="#5E4632" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="118" cy="112" r="4" fill="#E6D5B8"/>
  `);
}

export function gateArt() {
  return svg(`
    <ellipse cx="150" cy="188" rx="118" ry="16" fill="#9DB08F" opacity="0.55"/>
    <rect x="30" y="156" width="200" height="14" rx="4" fill="#5E4632" opacity="0.18"/>
    <rect x="28" y="146" width="204" height="16" rx="4" fill="#C9A77C"/>
    <rect x="28" y="146" width="204" height="5" rx="2" fill="#ffffff" opacity="0.35"/>
    <rect x="28" y="146" width="204" height="16" rx="4" fill="none" stroke="${INK}" stroke-width="3"/>
    ${toyBlock(58, 108, 40, 36, '#C98A6A')}
    ${toyBlock(100, 120, 70, 24, '#E6D5B8')}
    ${toyBlock(78, 72, 30, 34, '#9DB08F')}
    ${toyBlock(168, 104, 24, 40, '#93AAB7')}
    ${toyBlock(150, 86, 56, 18, '#C9A77C')}
    <circle cx="206" cy="158" r="16" fill="#5E4632" stroke="${INK}" stroke-width="3"/>
    <circle cx="206" cy="158" r="6" fill="#E6D5B8"/>
    <circle cx="201" cy="153" r="3" fill="#ffffff" opacity="0.35"/>
  `, '0 0 280 220');
}
