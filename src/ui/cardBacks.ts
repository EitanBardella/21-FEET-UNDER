// Diseños de reverso de carta (19x26 píxeles lógicos, se dibujan a 4x).
import { COLORS } from './sprites';

export type CardBackId = 'clasico' | 'playa' | 'palos' | 'vip' | 'noche' | 'tinta';

export interface CardBackDesign {
  id: CardBackId;
  name: string;
  rows: string[];
  palette: Record<string, string>;
}

const W = 19;
const H = 26;

function frame(fill: (x: number, y: number) => string): string[] {
  const rows: string[] = [];
  for (let y = 0; y < H; y++) {
    let r = '';
    for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) r += 'k';
      else if (x === 1 || y === 1 || x === W - 2 || y === H - 2) r += 'p';
      else r += fill(x, y);
    }
    rows.push(r);
  }
  return rows;
}

function stamp(rows: string[], art: string[], cx: number, cy: number): string[] {
  const out = rows.map((r) => r.split(''));
  const h = art.length;
  const w = art[0].length;
  art.forEach((line, dy) =>
    line.split('').forEach((ch, dx) => {
      if (ch !== '.') out[cy - Math.floor(h / 2) + dy][cx - Math.floor(w / 2) + dx] = ch;
    }),
  );
  return out.map((r) => r.join(''));
}

const EMBLEM = ['..p..', '.pgp.', 'pgkgp', '.pgp.', '..p..'];
const SUN = ['..g..', '.ggg.', 'ggggg', '.ggg.', '..g..'];
const MOON = ['.pp..', 'pp...', 'pp...', 'pp...', '.pp..'];
const HEART = ['r.r', 'rrr', '.r.'];
const SPADE = ['.k.', 'kkk', '.k.'];

export const CARD_BACKS: CardBackDesign[] = [
  {
    id: 'clasico',
    name: 'CLÁSICO ROJO',
    rows: stamp(frame((x, y) => ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0 ? 'g' : 'r')), EMBLEM, 9, 13),
    palette: { k: COLORS.ink, p: COLORS.paper, g: COLORS.gold, r: '#6e2223' },
  },
  {
    id: 'playa',
    name: 'PLAYA RETRO',
    rows: stamp(
      frame((x, y) => {
        if (y < 10) return y % 3 === 0 ? 'c' : 's';
        if (y < 18) return (x + y) % 3 === 0 ? 'w' : 'b';
        return (x * y) % 5 === 0 ? 'd' : 'a';
      }),
      SUN,
      13,
      6,
    ),
    palette: { k: COLORS.ink, p: COLORS.paper, s: '#3f7a7f', c: '#5a9095', b: COLORS.hit, w: '#7fa8a8', a: '#c9a98a', d: '#a88a6a', g: COLORS.gold },
  },
  {
    id: 'palos',
    name: 'TRAMA DE PALOS',
    rows: (() => {
      let rows = frame(() => 'q');
      for (let y = 4; y < H - 3; y += 5)
        for (let x = 4; x < W - 3; x += 5) rows = stamp(rows, (x + y) % 2 === 0 ? HEART : SPADE, x, y);
      return rows;
    })(),
    palette: { k: COLORS.ink, p: COLORS.paper, q: COLORS.paperShade, r: COLORS.blood },
  },
  {
    id: 'vip',
    name: 'DORADO VIP',
    rows: stamp(frame((x, y) => (x === 3 || y === 3 || x === W - 4 || y === H - 4 ? 'g' : (x + y) % 2 === 0 ? 'k' : 'n')), EMBLEM, 9, 13),
    palette: { k: COLORS.ink, p: COLORS.gold, g: COLORS.gold, n: '#2a2418' },
  },
  {
    id: 'noche',
    name: 'NOCHE ESTRELLADA',
    rows: stamp(frame((x, y) => ((x * 7 + y * 13) % 23 === 0 ? 'p' : y > 19 ? 'h' : 'n')), MOON, 9, 9),
    palette: { k: COLORS.ink, p: COLORS.paper, n: '#1f2a3a', h: '#2b3a4e' },
  },
  {
    id: 'tinta',
    name: 'TINTA Y SANGRE',
    rows: stamp(frame((x, y) => ((x - 2) % 4 === 0 && (y - 2) % 4 === 0 ? 'r' : 'k')), ['.r.', 'rrr', '.r.'], 9, 13),
    palette: { k: COLORS.ink, p: COLORS.paperShade, r: COLORS.blood },
  },
];

export function getCardBack(id: CardBackId | undefined): CardBackDesign {
  return CARD_BACKS.find((b) => b.id === id) ?? CARD_BACKS[0];
}
