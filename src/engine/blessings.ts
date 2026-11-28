import type { Mods } from './types';

/** Arcanos Mayores: lecturas de Tarot que alteran reglas. Cada uno puede salir al derecho o invertido. */
export type BlessingId =
  | 'el-mundo'
  | 'la-emperatriz'
  | 'el-carro'
  | 'la-justicia'
  | 'el-ermitano'
  | 'la-luna'
  | 'el-sumo'
  | 'la-fuerza'
  | 'el-sol'
  | 'la-muerte';

/** Efecto de una orientación: reglas permanentes (mods) y/o efectos instantáneos. */
export interface TarotSide {
  description: string;
  mods?: Mods;
  maxHp?: number;
  healFull?: boolean;
  coins?: number;
  /** Quema las N cartas comunes más débiles del mazo. */
  purge?: number;
}

export interface BlessingInfo {
  id: BlessingId;
  name: string;
  numeral: string;
  upright: TarotSide;
  reversed: TarotSide;
}

export interface Reading {
  id: BlessingId;
  reversed: boolean;
}

export const BLESSINGS: Record<BlessingId, BlessingInfo> = {
  'el-mundo': {
    id: 'el-mundo',
    name: 'EL MUNDO',
    numeral: 'XXI',
    upright: { description: '+20 PV MÁXIMOS Y CURACIÓN TOTAL AHORA.', maxHp: 20, healFull: true },
    reversed: { description: '+45 MONEDAS AHORA, PERO -10 PV MÁXIMOS.', coins: 45, maxHp: -10 },
  },
  'la-emperatriz': {
    id: 'la-emperatriz',
    name: 'LA EMPERATRIZ',
    numeral: 'III',
    upright: { description: 'TUS CORAZONES CURAN +2 PV EXTRA AL JUGARSE.', mods: { suitBonus: { hearts: 2 } } },
    reversed: { description: 'TUS CORAZONES +1 PV Y TUS DIAMANTES +1 MONEDA.', mods: { suitBonus: { hearts: 1, diamonds: 1 } } },
  },
  'el-carro': {
    id: 'el-carro',
    name: 'EL CARRO',
    numeral: 'VII',
    upright: { description: 'TUS TRÉBOLES HACEN +2 DE DAÑO EXTRA AL GANAR.', mods: { suitBonus: { clubs: 2 } } },
    reversed: { description: 'TRÉBOLES +4 DE DAÑO, PERO TUS PICAS YA NO DAN ESCUDO.', mods: { suitBonus: { clubs: 4, spades: -9 } } },
  },
  'la-justicia': {
    id: 'la-justicia',
    name: 'LA JUSTICIA',
    numeral: 'XI',
    upright: { description: 'GANAS LOS EMPATES: INFLIGES 6 DE DAÑO.', mods: { tieDamage: 6 } },
    reversed: { description: 'GANAS LOS EMPATES (3 DE DAÑO) Y EMPIEZAS CADA RONDA CON 2 DE ESCUDO.', mods: { tieDamage: 3, startShield: 2 } },
  },
  'el-ermitano': {
    id: 'el-ermitano',
    name: 'EL ERMITAÑO',
    numeral: 'IX',
    upright: { description: 'TU LÍMITE DE BUST PASA A SER 22 EN CADA RONDA.', mods: { baseLimit: 22 } },
    reversed: { description: 'TU LÍMITE PASA A 23, PERO PIERDES 15 PV MÁXIMOS.', mods: { baseLimit: 23 }, maxHp: -15 },
  },
  'la-luna': {
    id: 'la-luna',
    name: 'LA LUNA',
    numeral: 'XVIII',
    upright: { description: 'EMPIEZAS CADA RONDA CON 4 DE ESCUDO.', mods: { startShield: 4 } },
    reversed: { description: 'EMPIEZAS CADA RONDA CON 8 DE ESCUDO, PERO TUS CORAZONES NO CURAN.', mods: { startShield: 8, suitBonus: { hearts: -9 } } },
  },
  'el-sumo': {
    id: 'el-sumo',
    name: 'EL SUMO SACERDOTE',
    numeral: 'V',
    upright: { description: 'TUS DIAMANTES DAN +2 MONEDAS EXTRA.', mods: { suitBonus: { diamonds: 2 } } },
    reversed: { description: 'TUS DIAMANTES DAN +4 MONEDAS, PERO TUS TRÉBOLES NO SUMAN DAÑO.', mods: { suitBonus: { diamonds: 4, clubs: -9 } } },
  },
  'la-fuerza': {
    id: 'la-fuerza',
    name: 'LA FUERZA',
    numeral: 'VIII',
    upright: { description: 'TUS PICAS DAN +2 DE ESCUDO EXTRA.', mods: { suitBonus: { spades: 2 } } },
    reversed: { description: 'TUS PICAS +1 DE ESCUDO Y TUS TRÉBOLES +1 DE DAÑO.', mods: { suitBonus: { spades: 1, clubs: 1 } } },
  },
  'el-sol': {
    id: 'el-sol',
    name: 'EL SOL',
    numeral: 'XIX',
    upright: { description: 'CURACIÓN TOTAL AHORA Y TUS CORAZONES +1 PV.', healFull: true, mods: { suitBonus: { hearts: 1 } } },
    reversed: { description: '+60 MONEDAS AHORA, PERO TUS CORAZONES NO CURAN.', coins: 60, mods: { suitBonus: { hearts: -9 } } },
  },
  'la-muerte': {
    id: 'la-muerte',
    name: 'LA MUERTE',
    numeral: 'XIII',
    upright: { description: 'TUS TRÉBOLES +3 DE DAÑO, PERO PIERDES 20 PV MÁXIMOS.', mods: { suitBonus: { clubs: 3 } }, maxHp: -20 },
    reversed: { description: 'QUEMA LAS 3 CARTAS MÁS DÉBILES DE TU MAZO.', purge: 3 },
  },
};

export const ALL_BLESSINGS = Object.keys(BLESSINGS) as BlessingId[];

export function readingSide(r: Reading): TarotSide {
  return r.reversed ? BLESSINGS[r.id].reversed : BLESSINGS[r.id].upright;
}

/** Combina modificadores (lecturas de Tarot, mazo inicial) en un único set. */
export function mergeMods(list: readonly (Mods | undefined)[]): Mods {
  const out: Mods = {};
  for (const m of list) {
    if (!m) continue;
    if (m.suitBonus) {
      out.suitBonus = { ...out.suitBonus };
      for (const [suit, v] of Object.entries(m.suitBonus) as [keyof NonNullable<Mods['suitBonus']>, number][]) {
        out.suitBonus[suit] = (out.suitBonus[suit] ?? 0) + v;
      }
    }
    if (m.tieDamage) out.tieDamage = Math.max(out.tieDamage ?? 0, m.tieDamage);
    if (m.baseLimit) out.baseLimit = Math.max(out.baseLimit ?? 21, m.baseLimit);
    if (m.startShield) out.startShield = (out.startShield ?? 0) + m.startShield;
    if (m.firstRoundShield) out.firstRoundShield = (out.firstRoundShield ?? 0) + m.firstRoundShield;
    if (m.blindFirst) out.blindFirst = true;
  }
  return out;
}

export function combineMods(readings: readonly Reading[], extra?: Mods): Mods {
  return mergeMods([...readings.map((r) => readingSide(r).mods), extra]);
}
