import { ALL_BLESSINGS, BLESSINGS } from './blessings';
import { CATALOG, getTemplate, normalCard } from './cards';
import { DIFFICULTIES, type DeckId, type Difficulty } from './decks';
import { SUIT_NAMES } from './describe';
import type { RunState } from './run';
import type { Card, Suit } from './types';

/** Estadísticas persistentes del jugador (se guardan entre partidas). */
export interface MetaStats {
  sessions: number;
  victories: number;
  currentStreak: number;
  bestStreak: number;
  blackjacks: number;
  duelsWon: number;
  bossesDefeated: number;
  bestFloor: number;
  /** Veces jugada cada plantilla de carta, sumando todas las partidas. */
  plays: Record<string, number>;
  /** Ids de álbum descubiertos (plantillas de carta y `arcano:<id>`). */
  discovered: string[];
  /** Partidas ganadas en cada dificultad. */
  winsByDifficulty: Partial<Record<Difficulty, number>>;
}

export function emptyMeta(): MetaStats {
  return {
    sessions: 0,
    victories: 0,
    currentStreak: 0,
    bestStreak: 0,
    blackjacks: 0,
    duelsWon: 0,
    bossesDefeated: 0,
    bestFloor: 0,
    plays: {},
    discovered: [],
    winsByDifficulty: {},
  };
}

/** Completa campos faltantes (datos guardados por versiones anteriores). */
export function normalizeMeta(raw: Partial<MetaStats> | null | undefined): MetaStats {
  return {
    ...emptyMeta(),
    ...(raw ?? {}),
    plays: { ...(raw?.plays ?? {}) },
    discovered: [...(raw?.discovered ?? [])],
    winsByDifficulty: { ...(raw?.winsByDifficulty ?? {}) },
  };
}

export function recordSessionStart(meta: MetaStats): MetaStats {
  return { ...meta, sessions: meta.sessions + 1 };
}

/** Vuelca una partida terminada en las estadísticas persistentes. */
export function recordRunEnd(meta: MetaStats, run: RunState): MetaStats {
  const won = run.screen.kind === 'runWon';
  const plays = { ...meta.plays };
  for (const [t, n] of Object.entries(run.stats.plays)) plays[t] = (plays[t] ?? 0) + n;
  const currentStreak = won ? meta.currentStreak + 1 : 0;
  return {
    ...meta,
    victories: meta.victories + (won ? 1 : 0),
    currentStreak,
    bestStreak: Math.max(meta.bestStreak, currentStreak),
    blackjacks: meta.blackjacks + run.stats.blackjacks,
    duelsWon: meta.duelsWon + run.stats.combatsWon,
    bossesDefeated: meta.bossesDefeated + run.stats.bossesDefeated,
    bestFloor: Math.max(meta.bestFloor, run.floor),
    plays,
    winsByDifficulty: won ? { ...meta.winsByDifficulty, [run.difficulty]: (meta.winsByDifficulty[run.difficulty] ?? 0) + 1 } : meta.winsByDifficulty,
  };
}

// ---------------------------------------------------------------------------
// Desbloqueo de mazos
// ---------------------------------------------------------------------------

export function isDeckUnlocked(meta: MetaStats, id: DeckId): boolean {
  switch (id) {
    case 'clasico':
      return true;
    case 'avaro':
      return meta.bossesDefeated >= 1;
    case 'blindado':
      return meta.duelsWon >= 10;
    case 'caos':
      return meta.victories >= 1;
  }
}

/** Cada dificultad se abre ganando una partida en la anterior. */
export function isDifficultyUnlocked(meta: MetaStats, id: Difficulty): boolean {
  const req = DIFFICULTIES[id].requires;
  return req === null || (meta.winsByDifficulty[req] ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Álbum: todas las cartas del juego
// ---------------------------------------------------------------------------

export type AlbumEntry = { key: string; kind: 'card'; card: Card } | { key: string; kind: 'arcana'; id: (typeof ALL_BLESSINGS)[number] };

const NORMAL_SUITS: Exclude<Suit, 'none'>[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export const ALBUM: AlbumEntry[] = [
  ...NORMAL_SUITS.flatMap((suit) =>
    Array.from({ length: 10 }, (_, i) => {
      const card = normalCard(`album-${suit}-${i + 1}`, suit, i + 1);
      return { key: card.templateId, kind: 'card' as const, card };
    }),
  ),
  ...CATALOG.map((t) => ({ key: t.templateId, kind: 'card' as const, card: { id: `album-${t.templateId}`, templateId: t.templateId, suit: t.suit, value: t.value, rarity: t.rarity, name: t.name, effect: t.effect } })),
  ...ALL_BLESSINGS.map((id) => ({ key: `arcano:${id}`, kind: 'arcana' as const, id })),
];

/** Claves de álbum que el jugador puede ver en este momento de la partida. */
export function visibleAlbumKeys(run: RunState): string[] {
  const keys = new Set<string>(run.player.deck.map((c) => c.templateId));
  const s = run.screen;
  if (s.kind === 'combat') {
    for (const c of [...s.combat.enemy.hand, ...s.combat.enemy.discardPile]) keys.add(c.templateId);
  }
  if (s.kind === 'reward') s.options.forEach((c) => keys.add(c.templateId));
  if (s.kind === 'shop') s.offers.forEach((o) => keys.add(o.card.templateId));
  if (s.kind === 'tarot') s.options.forEach((o) => keys.add(`arcano:${o.id}`));
  run.player.blessings.forEach((b) => keys.add(`arcano:${b.id}`));
  return [...keys];
}

export function discover(meta: MetaStats, keys: readonly string[]): MetaStats {
  const known = new Set(meta.discovered);
  const fresh = keys.filter((k) => !known.has(k) && ALBUM.some((e) => e.key === k));
  if (fresh.length === 0) return meta;
  return { ...meta, discovered: [...meta.discovered, ...fresh] };
}

/** Nombre legible de una plantilla (para "carta más jugada"). */
export function templateName(templateId: string): string {
  const m = /^(spades|hearts|diamonds|clubs)-(-?\d+)$/.exec(templateId);
  if (m) return `${m[2]} DE ${SUIT_NAMES[m[1] as Suit]}`;
  try {
    return getTemplate(templateId).name ?? templateId;
  } catch {
    return templateId;
  }
}

export function mostPlayed(meta: MetaStats): { name: string; count: number } | null {
  const top = Object.entries(meta.plays).sort((a, b) => b[1] - a[1])[0];
  return top ? { name: templateName(top[0]), count: top[1] } : null;
}

export function arcanaName(id: (typeof ALL_BLESSINGS)[number]): string {
  return BLESSINGS[id].name;
}
