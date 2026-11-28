// Retrato modular por capas (20x20) para la credencial YOU.
import { COLORS, STEEL } from './sprites';

export interface PortraitConfig {
  bg: number;
  border: number;
  face: number;
  hair: number;
  hairColor: number;
  glasses: number;
  beard: number;
  clothes: number;
  hat: number;
}

export type PortraitLayer = keyof PortraitConfig;

export const DEFAULT_PORTRAIT: PortraitConfig = { bg: 0, border: 0, face: 1, hair: 1, hairColor: 0, glasses: 0, beard: 0, clothes: 0, hat: 0 };

const N = 20;
type Grid = string[][];
type Painter = (g: Grid) => void;

const set = (g: Grid, x: number, y: number, c: string) => {
  if (x >= 0 && x < N && y >= 0 && y < N) g[y][x] = c;
};
const rect = (g: Grid, x0: number, y0: number, x1: number, y1: number, c: string) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(g, x, y, c);
};
/** Fila horizontal simétrica respecto del centro (x 9.5). */
const row = (g: Grid, y: number, half: number, c: string) => rect(g, 10 - half, y, 9 + half, y, c);

// ---------------------------------------------------------------------------
// Opciones por capa: [etiqueta, pintor]
// ---------------------------------------------------------------------------

const SKIN = [
  { b: '#e3c3a0', s: '#c49a78' },
  { b: '#c9a98a', s: '#9c7c62' },
  { b: '#9c6f4e', s: '#7a5238' },
  { b: '#6b4a34', s: '#4f3424' },
  { b: '#a8b89a', s: '#7f9172' }, // goblin
];

const HAIR_COLORS = ['#3b281d', '#1d1c21', '#c48b3f', '#9e2a2b', '#b8afa2', '#4e3b52'];

export const LAYERS: { key: PortraitLayer; label: string; options: string[] }[] = [
  { key: 'hair', label: 'CABELLO', options: ['CALVO', 'CORTO', 'LARGO', 'CRESTA', 'RIZOS', 'COLETA'] },
  { key: 'hairColor', label: 'COLOR PELO', options: ['CASTAÑO', 'NEGRO', 'RUBIO', 'ROJO', 'CANOSO', 'VIOLETA'] },
  { key: 'face', label: 'ROSTRO', options: ['CLARO', 'TRIGUEÑO', 'MORENO', 'OSCURO', 'DUENDE'] },
  { key: 'glasses', label: 'GAFAS', options: ['NINGUNA', 'REDONDAS', 'DE SOL', 'MONÓCULO', 'PARCHE'] },
  { key: 'beard', label: 'VELLO', options: ['NINGUNO', 'BIGOTE', 'BARBA', 'CANDADO', 'PATILLAS'] },
  { key: 'clothes', label: 'ROPA', options: ['TRAJE', 'BUZO', 'CHALECO', 'REMERA', 'CAPA'] },
  { key: 'hat', label: 'SOMBRERO', options: ['NINGUNO', 'FEDORA', 'GORRA', 'CORONA', 'GORRO', 'VISERA'] },
  { key: 'bg', label: 'FONDO', options: ['PAÑO', 'VINO', 'NOCHE', 'RAYAS', 'BÓVEDA'] },
  { key: 'border', label: 'BORDE', options: ['ORO', 'PLATA', 'SANGRE', 'TINTA'] },
];

function paintFace(g: Grid, skin: (typeof SKIN)[number]) {
  // Cuello
  rect(g, 8, 14, 11, 15, skin.s);
  // Cabeza ovalada
  const halves = [2, 3, 4, 4, 4, 4, 4, 4, 3, 2];
  halves.forEach((h, i) => row(g, 4 + i, h, skin.b));
  // Sombra mandíbula y orejas
  row(g, 13, 2, skin.s);
  set(g, 5, 8, skin.s);
  set(g, 14, 8, skin.s);
  // Ojos, cejas, boca
  set(g, 8, 8, 'k');
  set(g, 11, 8, 'k');
  rect(g, 7, 7, 8, 7, skin.s);
  rect(g, 11, 7, 12, 7, skin.s);
  rect(g, 9, 11, 10, 11, '#7a3b33');
}

const CLOTHES: Painter[] = [
  // Traje con camisa y corbata
  (g) => {
    for (let y = 15; y < N; y++) row(g, y, 4 + (y - 15), '#2b2e33');
    rect(g, 9, 15, 10, 19, COLORS.paper);
    rect(g, 9, 16, 10, 19, COLORS.blood);
  },
  // Buzo con capucha
  (g) => {
    for (let y = 15; y < N; y++) row(g, y, 4 + (y - 15), COLORS.hit);
    rect(g, 8, 17, 8, 19, COLORS.paperShade);
    rect(g, 11, 17, 11, 19, COLORS.paperShade);
  },
  // Chaleco dorado
  (g) => {
    for (let y = 15; y < N; y++) row(g, y, 4 + (y - 15), COLORS.paper);
    for (let y = 15; y < N; y++) row(g, y, 2 + (y - 15), COLORS.gold);
    rect(g, 9, 15, 10, 19, COLORS.paper);
  },
  // Remera roja
  (g) => {
    for (let y = 15; y < N; y++) row(g, y, 4 + (y - 15), COLORS.stand);
  },
  // Capa oscura con broche
  (g) => {
    for (let y = 15; y < N; y++) row(g, y, 5 + (y - 15), '#4e3b52');
    set(g, 9, 15, COLORS.gold);
    set(g, 10, 15, COLORS.gold);
  },
];

const HAIRS: ((g: Grid, c: string) => void)[] = [
  () => {},
  (g, c) => {
    row(g, 3, 3, c);
    row(g, 4, 4, c);
    rect(g, 5, 5, 6, 6, c);
    rect(g, 13, 5, 14, 6, c);
  },
  (g, c) => {
    row(g, 3, 3, c);
    row(g, 4, 4, c);
    rect(g, 4, 5, 5, 14, c);
    rect(g, 14, 5, 15, 14, c);
  },
  (g, c) => {
    rect(g, 9, 0, 10, 4, c);
  },
  (g, c) => {
    for (let x = 4; x <= 15; x++) {
      set(g, x, 3 + (x % 2), c);
      set(g, x, 4, c);
    }
    rect(g, 4, 5, 5, 8, c);
    rect(g, 14, 5, 15, 8, c);
  },
  (g, c) => {
    row(g, 3, 3, c);
    row(g, 4, 4, c);
    rect(g, 15, 4, 16, 10, c);
  },
];

const GLASSES: Painter[] = [
  () => {},
  (g) => {
    rect(g, 7, 7, 9, 9, 'k');
    rect(g, 10, 7, 12, 9, 'k');
    set(g, 8, 8, '#b8d0d8');
    set(g, 11, 8, '#b8d0d8');
  },
  (g) => {
    rect(g, 6, 8, 13, 8, 'k');
    rect(g, 7, 8, 9, 9, 'k');
    rect(g, 10, 8, 12, 9, 'k');
  },
  (g) => {
    rect(g, 10, 7, 12, 9, COLORS.gold);
    set(g, 11, 8, '#b8d0d8');
    rect(g, 12, 10, 12, 12, COLORS.gold);
  },
  (g) => {
    rect(g, 10, 7, 12, 9, 'k');
    rect(g, 6, 6, 9, 6, 'k');
    rect(g, 13, 6, 14, 6, 'k');
  },
];

const BEARDS: ((g: Grid, c: string) => void)[] = [
  () => {},
  (g, c) => rect(g, 8, 10, 11, 10, c),
  (g, c) => {
    rect(g, 6, 10, 13, 12, c);
    row(g, 13, 3, c);
    rect(g, 9, 11, 10, 11, '#7a3b33');
  },
  (g, c) => {
    rect(g, 8, 10, 11, 10, c);
    rect(g, 9, 12, 10, 13, c);
  },
  (g, c) => {
    rect(g, 5, 7, 6, 10, c);
    rect(g, 13, 7, 14, 10, c);
  },
];

const HATS: Painter[] = [
  () => {},
  (g) => {
    rect(g, 6, 1, 13, 3, '#3b281d');
    rect(g, 6, 3, 13, 3, COLORS.blood);
    rect(g, 3, 4, 16, 4, '#3b281d');
  },
  (g) => {
    rect(g, 6, 2, 13, 4, COLORS.hit);
    rect(g, 12, 4, 17, 4, COLORS.hit);
  },
  (g) => {
    rect(g, 6, 2, 13, 4, COLORS.gold);
    for (const x of [6, 9, 10, 13]) set(g, x, 1, COLORS.gold);
    set(g, 9, 3, COLORS.blood);
    set(g, 10, 3, COLORS.blood);
  },
  (g) => {
    rect(g, 5, 2, 14, 4, COLORS.stand);
    rect(g, 5, 4, 14, 4, COLORS.paper);
    rect(g, 9, 0, 10, 1, COLORS.paper);
  },
  (g) => {
    rect(g, 4, 4, 15, 4, COLORS.ink);
    rect(g, 5, 3, 14, 3, '#3f7a7f');
  },
];

const BACKGROUNDS: ((g: Grid) => void)[] = [
  (g) => rect(g, 0, 0, N - 1, N - 1, COLORS.felt),
  (g) => rect(g, 0, 0, N - 1, N - 1, '#4a2a30'),
  (g) => {
    rect(g, 0, 0, N - 1, N - 1, '#1f2a3a');
    for (const [x, y] of [[2, 2], [16, 3], [3, 15], [17, 13], [14, 1]]) set(g, x, y, COLORS.paper);
  },
  (g) => {
    for (let y = 0; y < N; y++) rect(g, 0, y, N - 1, y, y % 4 < 2 ? '#3d4a52' : '#2b2e33');
  },
  (g) => {
    rect(g, 0, 0, N - 1, N - 1, '#2e2a20');
    for (let x = 0; x < N; x += 4) rect(g, x, 0, x, N - 1, '#3b3426');
  },
];

const BORDERS = [COLORS.gold, STEEL, COLORS.blood, COLORS.ink];

/** Compone el retrato. Devuelve filas + paleta para PixelSprite (cada color es su propio carácter). */
export function composePortrait(cfg: PortraitConfig): { rows: string[]; palette: Record<string, string> } {
  const fig: Grid = Array.from({ length: N }, () => Array<string>(N).fill('.'));
  const hairColor = HAIR_COLORS[cfg.hairColor % HAIR_COLORS.length];
  CLOTHES[cfg.clothes % CLOTHES.length](fig);
  paintFace(fig, SKIN[cfg.face % SKIN.length]);
  BEARDS[cfg.beard % BEARDS.length](fig, hairColor);
  HAIRS[cfg.hair % HAIRS.length](fig, hairColor);
  GLASSES[cfg.glasses % GLASSES.length](fig);
  HATS[cfg.hat % HATS.length](fig);

  // Contorno de la figura
  const out: Grid = fig.map((r) => [...r]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (fig[y][x] !== '.') continue;
      const nb = [fig[y - 1]?.[x], fig[y + 1]?.[x], fig[y][x - 1], fig[y][x + 1]];
      if (nb.some((c) => c && c !== '.')) out[y][x] = 'k';
    }

  // Fondo debajo y borde encima
  const bg: Grid = Array.from({ length: N }, () => Array<string>(N).fill('.'));
  BACKGROUNDS[cfg.bg % BACKGROUNDS.length](bg);
  const border = BORDERS[cfg.border % BORDERS.length];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (out[y][x] === '.') out[y][x] = bg[y][x];
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) out[y][x] = border;
    }

  // Convertir colores a caracteres de paleta
  const palette: Record<string, string> = {};
  const codes = new Map<string, string>();
  const alphabet = 'abcdefghijlmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const code = (color: string) => {
    if (color === 'k') color = COLORS.ink;
    if (!codes.has(color)) {
      const ch = alphabet[codes.size];
      codes.set(color, ch);
      palette[ch] = color;
    }
    return codes.get(color)!;
  };
  return { rows: out.map((r) => r.map(code).join('')), palette };
}

export function randomPortrait(): PortraitConfig {
  const pick = (n: number) => Math.floor(Math.random() * n);
  const cfg = { ...DEFAULT_PORTRAIT };
  for (const l of LAYERS) cfg[l.key] = pick(l.options.length);
  return cfg;
}
