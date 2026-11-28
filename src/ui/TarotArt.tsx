// Ilustraciones procedurales en pixel art (24x32) para los Arcanos Mayores, con marco ornamentado.
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { BLESSINGS, readingSide, type BlessingId, type Reading } from '../engine';
import { PixelSprite } from './PixelSprite';
import { COLORS } from './sprites';

const W = 24;
const H = 32;

/** Paleta común de las ilustraciones. */
const PAL: Record<string, string> = {
  k: COLORS.ink,
  p: COLORS.paper,
  q: COLORS.paperShade,
  g: COLORS.gold,
  d: '#8f6328',
  r: COLORS.blood,
  R: '#6e2223',
  t: COLORS.hit,
  T: '#1a3639',
  s: '#3f7a7f',
  n: '#1f2a3a',
  N: '#2b3a4e',
  v: '#4e3b52',
  w: '#c9a98a',
  W: '#9c7c62',
  f: COLORS.felt,
  F: '#182920',
  e: '#6f8590',
  y: '#e0c27a',
};

class Canvas {
  g: string[][];
  constructor(bg: string) {
    this.g = Array.from({ length: H }, () => Array<string>(W).fill(bg));
  }
  set(x: number, y: number, c: string) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx >= 0 && rx < W && ry >= 0 && ry < H) this.g[ry][rx] = c;
  }
  rect(x0: number, y0: number, x1: number, y1: number, c: string) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  circle(cx: number, cy: number, r: number, c: string, ring?: string) {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d <= r + 0.3) this.set(cx + x, cy + y, ring && d > r - 0.9 ? ring : c);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  /** Gradiente de cielo por bandas. */
  bands(colors: string[], y0 = 0, y1 = H - 1) {
    const h = (y1 - y0 + 1) / colors.length;
    for (let y = y0; y <= y1; y++) this.rect(0, y, W - 1, y, colors[Math.min(colors.length - 1, Math.floor((y - y0) / h))]);
  }
  /** Figura humana simple de pie con túnica. */
  figure(cx: number, top: number, robe: string, skin = 'w') {
    this.circle(cx, top + 2, 2, skin);
    this.set(cx - 1, top + 2, 'k');
    this.set(cx + 1, top + 2, 'k');
    for (let i = 0; i < 12; i++) this.rect(cx - 2 - Math.floor(i / 4), top + 5 + i, cx + 2 + Math.floor(i / 4), top + 5 + i, robe);
  }
  rows(): string[] {
    return this.g.map((r) => r.join(''));
  }
}

const ART: Record<BlessingId, () => string[]> = {
  'el-sol': () => {
    const c = new Canvas('s');
    c.bands(['y', 'g', 'd'], 0, 18);
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      c.line(12 + Math.cos(ang) * 6, 9 + Math.sin(ang) * 6, 12 + Math.cos(ang) * 10, 9 + Math.sin(ang) * 10, a % 2 ? 'p' : 'g');
    }
    c.circle(12, 9, 5, 'y', 'd');
    c.set(10, 8, 'k');
    c.set(14, 8, 'k');
    c.rect(11, 11, 13, 11, 'd');
    c.rect(0, 19, 23, 23, 'R');
    for (let x = 0; x < W; x += 3) c.rect(x, 19, x, 23, 'r');
    c.rect(0, 24, 23, 31, 'w');
    c.figure(12, 20, 'p');
    return c.rows();
  },
  'la-muerte': () => {
    const c = new Canvas('n');
    c.bands(['n', 'N', 'v'], 0, 24);
    c.circle(18, 5, 3, 'p');
    c.circle(19, 4, 2, 'n');
    c.rect(0, 25, 23, 31, 'F');
    c.circle(10, 8, 3, 'p');
    c.set(9, 8, 'k');
    c.set(11, 8, 'k');
    c.rect(9, 10, 11, 10, 'k');
    for (let i = 0; i < 14; i++) c.rect(8 - Math.floor(i / 5), 12 + i, 12 + Math.floor(i / 5), 12 + i, 'k');
    c.rect(10, 13, 10, 22, 'q');
    for (let y = 14; y < 21; y += 2) c.rect(9, y, 11, y, 'q');
    c.line(16, 4, 16, 28, 'd');
    c.line(16, 4, 21, 7, 'e');
    c.line(21, 7, 22, 10, 'e');
    c.rect(3, 27, 5, 28, 'r');
    c.rect(19, 28, 21, 29, 'r');
    return c.rows();
  },
  'la-emperatriz': () => {
    const c = new Canvas('f');
    c.bands(['s', 'f', 'F'], 0, 31);
    c.rect(5, 6, 18, 22, 'R');
    c.rect(6, 7, 17, 21, 'r');
    c.figure(12, 6, 'p');
    for (const x of [10, 12, 14]) c.set(x, 4, 'g');
    c.rect(10, 5, 14, 5, 'g');
    c.circle(6, 20, 2, 'g', 'd');
    c.set(6, 20, 'r');
    for (let x = 1; x < W; x += 3) {
      c.line(x, 31, x, 25, 'y');
      c.set(x, 24, 'g');
    }
    return c.rows();
  },
  'la-justicia': () => {
    const c = new Canvas('v');
    c.rect(1, 0, 3, 31, 'q');
    c.rect(20, 0, 22, 31, 'q');
    c.rect(4, 0, 19, 31, 'R');
    c.figure(12, 7, 'r');
    c.rect(10, 6, 14, 6, 'g');
    c.line(12, 3, 12, 12, 'e');
    c.line(16, 4, 16, 16, 'e');
    c.rect(15, 3, 17, 3, 'g');
    c.line(5, 13, 9, 13, 'g');
    c.line(5, 13, 4, 16, 'g');
    c.line(9, 13, 10, 16, 'g');
    c.rect(3, 16, 5, 16, 'g');
    c.rect(9, 16, 11, 16, 'g');
    c.rect(0, 28, 23, 31, 'k');
    return c.rows();
  },
  'el-mundo': () => {
    const c = new Canvas('n');
    for (const [x, y] of [[2, 2], [21, 3], [3, 28], [20, 29], [12, 1]]) c.set(x, y, 'p');
    for (let a = 0; a < 40; a++) {
      const ang = (a / 40) * Math.PI * 2;
      c.set(12 + Math.cos(ang) * 8, 16 + Math.sin(ang) * 11, a % 3 ? 'f' : 'g');
      c.set(12 + Math.cos(ang) * 7, 16 + Math.sin(ang) * 10, 'F');
    }
    c.figure(12, 9, 'v', 'w');
    c.circle(3, 4, 1, 'g');
    c.circle(20, 4, 1, 'q');
    c.circle(3, 27, 1, 'r');
    c.circle(20, 27, 1, 'e');
    return c.rows();
  },
  'el-carro': () => {
    const c = new Canvas('s');
    c.bands(['s', 'N'], 0, 16);
    c.rect(0, 17, 23, 31, 'w');
    c.rect(5, 4, 18, 6, 'n');
    for (const x of [7, 11, 15]) c.set(x, 5, 'y');
    c.rect(6, 7, 6, 18, 'q');
    c.rect(17, 7, 17, 18, 'q');
    c.figure(12, 8, 'e');
    c.rect(4, 17, 19, 22, 'R');
    c.circle(6, 24, 2, 'k', 'd');
    c.circle(17, 24, 2, 'k', 'd');
    c.rect(1, 25, 4, 28, 'k');
    c.rect(19, 25, 22, 28, 'p');
    return c.rows();
  },
  'el-ermitano': () => {
    const c = new Canvas('n');
    c.bands(['n', 'N'], 0, 31);
    c.line(0, 31, 10, 18, 'q');
    c.line(10, 18, 23, 28, 'q');
    for (let y = 19; y < 32; y++) c.rect(Math.max(0, 10 - (y - 18)), y, Math.min(23, 10 + (y - 18)), y, 'e');
    c.figure(9, 6, 'q', 'w');
    c.rect(7, 4, 11, 5, 'q');
    c.line(5, 8, 5, 26, 'd');
    c.circle(15, 11, 2, 'y', 'g');
    c.line(14, 8, 12, 10, 'k');
    c.set(15, 11, 'p');
    return c.rows();
  },
  'la-luna': () => {
    const c = new Canvas('n');
    c.circle(12, 7, 5, 'y', 'g');
    c.circle(14, 6, 4, 'n');
    for (const [x, y] of [[6, 14], [18, 15], [10, 16], [15, 13]]) c.set(x, y, 'g');
    c.rect(1, 12, 4, 26, 'q');
    c.rect(19, 12, 22, 26, 'q');
    c.rect(2, 10, 3, 11, 'q');
    c.rect(20, 10, 21, 11, 'q');
    c.rect(0, 27, 23, 31, 'T');
    c.line(12, 27, 12, 18, 'w');
    c.rect(10, 29, 13, 30, 'r');
    return c.rows();
  },
  'el-sumo': () => {
    const c = new Canvas('R');
    c.rect(1, 0, 4, 31, 'q');
    c.rect(19, 0, 22, 31, 'k');
    c.figure(12, 8, 'r');
    c.rect(10, 4, 14, 7, 'g');
    c.rect(11, 2, 13, 3, 'g');
    c.rect(12, 1, 12, 1, 'g');
    c.line(16, 12, 16, 8, 'w');
    c.line(15, 8, 17, 8, 'w');
    c.rect(7, 26, 9, 29, 'p');
    c.rect(14, 26, 16, 29, 'p');
    return c.rows();
  },
  'la-fuerza': () => {
    const c = new Canvas('y');
    c.bands(['y', 'g'], 0, 31);
    c.line(8, 3, 16, 3, 'k');
    c.circle(9, 3, 1, 'y', 'k');
    c.circle(15, 3, 1, 'y', 'k');
    c.figure(8, 6, 'p');
    c.circle(16, 22, 5, 'd');
    c.circle(16, 22, 3, 'g');
    c.set(15, 21, 'k');
    c.set(17, 21, 'k');
    c.rect(15, 24, 17, 24, 'r');
    c.rect(11, 25, 21, 29, 'd');
    return c.rows();
  },
};

/** Marco ornamentado: borde doble dorado con esquinas en rombo. */
function framed(rows: string[]): string[] {
  const FW = W + 6;
  const FH = H + 6;
  const out: string[] = [];
  for (let y = 0; y < FH; y++) {
    let r = '';
    for (let x = 0; x < FW; x++) {
      const edge = Math.min(x, y, FW - 1 - x, FH - 1 - y);
      const corner = (x < 4 || x > FW - 5) && (y < 4 || y > FH - 5);
      if (edge === 0) r += 'k';
      else if (edge === 1) r += corner ? 'p' : 'g';
      else if (edge === 2) r += (x + y) % 2 === 0 ? 'd' : 'k';
      else if (edge === 3) r += 'g';
      else r += rows[y - 3]?.[x - 3] ?? 'k';
    }
    out.push(r);
  }
  return out;
}

export function TarotIllustration({ id, pixel = 4 }: { id: BlessingId; pixel?: number }) {
  const rows = useMemo(() => framed(ART[id]()), [id]);
  return <PixelSprite rows={rows} palette={PAL} pixel={pixel} />;
}

/** Carta de Tarot completa: arte, numeral y nombre. Gira 180° si sale invertida. */
export function TarotCard({ reading, pixel = 4, selected, showText = true }: { reading: Reading; pixel?: number; selected?: boolean; showText?: boolean }) {
  const b = BLESSINGS[reading.id];
  const side = readingSide(reading);
  return (
    <div className="flex flex-col items-center gap-[8px]">
      <motion.div className="tarot-card relative flex flex-col items-center gap-[4px] p-[6px]" animate={{ rotate: reading.reversed ? 180 : 0 }}>
        <span className="font-pixel text-[9px] text-gold">{b.numeral}</span>
        <TarotIllustration id={reading.id} pixel={pixel} />
        <span className="font-pixel text-center text-[8px] leading-tight text-paper">{b.name}</span>
        {selected && <div className="select-ring pointer-events-none absolute -inset-[6px]" />}
      </motion.div>
      {showText && (
        <div className="flex w-[180px] flex-col items-center gap-[2px] text-center">
          <span className="font-pixel text-[7px]" style={{ color: reading.reversed ? COLORS.blood : COLORS.gold }}>
            {reading.reversed ? 'INVERTIDA' : 'AL DERECHO'}
          </span>
          <span className="font-term text-[17px] leading-[15px] text-paper">{side.description}</span>
        </div>
      )}
    </div>
  );
}
