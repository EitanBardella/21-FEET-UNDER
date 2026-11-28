import type { Suit } from '../engine';

export const COLORS = {
  void: '#121417',
  felt: '#21362b',
  feltDark: '#182920',
  paper: '#e8e0d5',
  paperShade: '#b8afa2',
  ink: '#1d1c21',
  blood: '#a62c2b',
  hit: '#2d5a5e',
  stand: '#9e2a2b',
  gold: '#c48b3f',
} as const;

export const SUIT_SPRITES: Record<Suit, string[]> = {
  hearts: [
    '.##.##.',
    '#######',
    '#######',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ],
  diamonds: [
    '...#...',
    '..###..',
    '.#####.',
    '#######',
    '.#####.',
    '..###..',
    '...#...',
  ],
  spades: [
    '...#...',
    '..###..',
    '.#####.',
    '#######',
    '#######',
    '.##.##.',
    '...#...',
    '..###..',
  ],
  none: [
    '...#...',
    '...#...',
    '..###..',
    '#######',
    '..###..',
    '.##.##.',
    '##...##',
  ],
  clubs: [
    '..###..',
    '.#####.',
    '..###..',
    '##.#.##',
    '#######',
    '##.#.##',
    '...#...',
    '..###..',
  ],
};

export const isRedSuit = (s: Suit) => s === 'hearts' || s === 'diamonds';

export const COIN_SPRITE = [
  '..####..',
  '.#hhhh#.',
  '#hh##hh#',
  '#h#hh#h#',
  '#h#hh#h#',
  '#hh##hh#',
  '.#hhhh#.',
  '..####..',
];

export const HEART_SMALL = ['#.#', '###', '.#.'];

// ---------------------------------------------------------------------------
// Dorso de carta (patrón de rombos)
// ---------------------------------------------------------------------------

export function cardBackRows(w = 19, h = 26): string[] {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      const inner = x === 1 || y === 1 || x === w - 2 || y === h - 2;
      if (edge) row += 'k';
      else if (inner) row += 'p';
      else if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) row += 'g';
      else row += 'r';
    }
    rows.push(row);
  }
  // Emblema central
  const cy = Math.floor(h / 2);
  const cx = Math.floor(w / 2);
  const emblem = ['..p..', '.pgp.', 'pgkgp', '.pgp.', '..p..'];
  emblem.forEach((line, dy) => {
    const y = cy - 2 + dy;
    const chars = rows[y].split('');
    line.split('').forEach((ch, dx) => {
      if (ch !== '.') chars[cx - 2 + dx] = ch;
    });
    rows[y] = chars.join('');
  });
  return rows;
}

export const CARD_BACK_PALETTE = { k: COLORS.ink, p: COLORS.paper, g: COLORS.gold, r: '#6e2223' };

// ---------------------------------------------------------------------------
// Retratos procedurales 16x16 (simétricos)
// ---------------------------------------------------------------------------

function mulberry(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Genera un retrato pixel art simétrico.
 * Caracteres: o contorno, b piel, s sombra, h capucha/sombrero, c ropa, e ojos, m boca.
 */
export function generatePortrait(seed: number, kind: 'player' | 'enemy'): string[] {
  const N = 16;
  const rand = mulberry(seed);
  const g: string[][] = Array.from({ length: N }, () => Array<string>(N).fill('.'));
  const set = (x: number, y: number, ch: string) => {
    if (x < 0 || x >= N / 2 || y < 0 || y >= N) return;
    g[y][x] = ch;
    g[y][N - 1 - x] = ch;
  };

  const headHalf = 3 + Math.floor(rand() * 2); // 3-4
  const headTop = 3 + Math.floor(rand() * 2);
  const headBottom = 10;

  for (let y = headTop; y <= headBottom; y++) {
    const round = y === headTop || y === headBottom ? 1 : 0;
    const jaw = kind === 'enemy' && y >= headBottom - 1 ? 1 : 0;
    const half = headHalf - round - jaw;
    for (let x = 8 - half - 1; x < 8; x++) set(x, y, 'b');
  }
  // cuello
  set(6, 11, 's');
  set(7, 11, 's');
  // hombros / ropa
  for (let y = 12; y < N; y++) {
    const half = 4 + (y - 12) + Math.floor(rand() * 1.5);
    for (let x = Math.max(0, 8 - half); x < 8; x++) set(x, y, 'c');
  }

  // capucha (jugador) o cuernos/corona (rival)
  if (kind === 'player') {
    const top = headTop - 2;
    for (let y = top; y <= headTop + 1; y++) {
      const half = headHalf + (y - top >= 1 ? 1 : 0);
      for (let x = 8 - half - 1; x < 8; x++) set(x, y, 'h');
    }
    for (let y = headTop + 2; y <= headBottom - 1; y++) set(8 - headHalf - 2, y, 'h');
  } else {
    const hornX = 8 - headHalf - 1 + Math.floor(rand() * 2);
    for (let y = 0; y < headTop; y++) set(hornX + Math.floor((headTop - y) / 2), y, 'h');
    for (let x = 8 - headHalf; x < 8; x++) set(x, headTop - 1, 'h');
  }

  // sombra inferior de la cara
  for (let x = 0; x < 8; x++) if (g[headBottom][x] === 'b') g[headBottom][x] = g[headBottom][N - 1 - x] = 's';

  // ojos
  const eyeY = headTop + 2 + Math.floor(rand() * 2);
  const eyeX = 5 + Math.floor(rand() * 2);
  set(eyeX, eyeY, 'e');
  if (kind === 'enemy') set(eyeX, eyeY + 1, 'o');

  // boca
  const mouthY = Math.min(headBottom - 1, eyeY + 3);
  const mouthW = 1 + Math.floor(rand() * 2);
  for (let i = 0; i < mouthW; i++) set(7 - i, mouthY, kind === 'enemy' ? 'o' : 'm');
  if (kind === 'enemy') set(7 - mouthW, mouthY - 1, 'o');

  // contorno
  const out = g.map((r) => [...r]);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (g[y][x] !== '.') continue;
      const neighbours = [g[y - 1]?.[x], g[y + 1]?.[x], g[y][x - 1], g[y][x + 1]];
      if (neighbours.some((n) => n && n !== '.' && n !== 'o')) out[y][x] = 'o';
    }
  }
  return out.map((r) => r.join(''));
}

export const STEEL = '#6f8590';
export const STEEL_DARK = '#4e5f68';
export const WOOD = '#5a3d2b';
export const WOOD_DARK = '#3b281d';

export const SHIELD_ICON = ['#######', '#sssss#', '#sssss#', '#sssss#', '.#sss#.', '..#s#..', '...#...'];

export const NODE_ICONS = {
  duel: [
    '........##',
    '.......#s#',
    '......#s#.',
    '.....#s#..',
    '.#..#s#...',
    '..##s#....',
    '..#g#.....',
    '.#g#.#....',
    '#g#.......',
    '##........',
  ],
  tavern: [
    '..........',
    '.#######..',
    '.#wwwww#..',
    '.#aaaaa###',
    '.#aaaaa#.#',
    '.#aaaaa#.#',
    '.#aaaaa###',
    '.#aaaaa#..',
    '.#######..',
    '..........',
  ],
  shop: [
    '...####...',
    '....##....',
    '..#gggg#..',
    '.#ggaagg#.',
    '#ggaggggg#',
    '#gggaagg##',
    '#ggggggag#',
    '#gggaagg##',
    '.#gggggg#.',
    '..######..',
  ],
  event: [
    '..######..',
    '.##....##.',
    '.##....##.',
    '......##..',
    '.....##...',
    '....##....',
    '....##....',
    '..........',
    '....##....',
    '....##....',
  ],
  boss: [
    '..######..',
    '.#wwwwww#.',
    '#wwwwwwww#',
    '#w##ww##w#',
    '#w##ww##w#',
    '#wwwwwwww#',
    '.#www#ww#.',
    '..#w#w#w..',
    '..######..',
    '..........',
  ],
  rest: [
    '..........',
    '.##.##....',
    '#rr#rr#...',
    '#rrrrr#...',
    '.#rrr#....',
    '..#r#..##.',
    '...#..#..#',
    '......#..#',
    '.......##.',
    '..........',
  ],
  upgrade: [
    '....#.....',
    '...#g#....',
    '..#ggg#...',
    '.#ggggg#..',
    '###ggg###.',
    '..#ggg#...',
    '..#ggg#...',
    '..#ggg#...',
    '..#####...',
    '..........',
  ],
  duplicate: [
    '#####.....',
    '#www#.....',
    '#w#######.',
    '#w#wwwww#.',
    '###wwwww#.',
    '..#wwwww#.',
    '..#wwwww#.',
    '..#######.',
    '..........',
    '..........',
  ],
} as const;

export const ICON_PALETTE = { '#': COLORS.ink, s: COLORS.paperShade, g: COLORS.gold, w: COLORS.paper, a: '#8f6328', r: COLORS.blood };

export const PORTRAIT_PALETTES = {
  player: {
    o: COLORS.ink,
    b: '#c9a98a',
    s: '#9c7c62',
    h: COLORS.hit,
    c: '#3d4a52',
    e: COLORS.ink,
    m: '#7a3b33',
  },
  enemy: {
    o: COLORS.ink,
    b: COLORS.paper,
    s: COLORS.paperShade,
    h: COLORS.gold,
    c: COLORS.stand,
    e: COLORS.blood,
    m: COLORS.ink,
  },
} as const;

/** Paleta y semilla del retrato por arquetipo de rival. */
export const ENEMY_LOOKS: Record<string, { seed: number; palette: Record<string, string> }> = {
  crupier: { seed: 104, palette: { ...PORTRAIT_PALETTES.enemy } },
  condesa: { seed: 2031, palette: { o: COLORS.ink, b: '#b88f8f', s: '#8f6a6a', h: '#4e3b52', c: '#6e2223', e: COLORS.ink, m: COLORS.ink } },
  usurero: { seed: 77, palette: { o: COLORS.ink, b: '#a8a070', s: '#7d7650', h: COLORS.gold, c: COLORS.hit, e: COLORS.gold, m: COLORS.ink } },
  caballero: { seed: 5150, palette: { o: COLORS.ink, b: STEEL, s: STEEL_DARK, h: '#3d4a52', c: STEEL_DARK, e: COLORS.blood, m: COLORS.ink } },
  inspector: { seed: 1312, palette: { o: COLORS.ink, b: '#c9a98a', s: '#9c7c62', h: COLORS.ink, c: '#3d4a52', e: COLORS.ink, m: COLORS.blood } },
  ciega: { seed: 4242, palette: { o: COLORS.ink, b: COLORS.paper, s: COLORS.paperShade, h: '#4e3b52', c: '#6e2223', e: COLORS.paper, m: COLORS.blood } },
  banquero: { seed: 999, palette: { o: COLORS.ink, b: '#a8a070', s: '#7d7650', h: COLORS.gold, c: COLORS.ink, e: COLORS.gold, m: COLORS.ink } },
  'rey-cripta': { seed: 666, palette: { o: COLORS.ink, b: COLORS.paper, s: COLORS.paperShade, h: COLORS.gold, c: '#4e3b52', e: COLORS.blood, m: COLORS.ink } },
};
