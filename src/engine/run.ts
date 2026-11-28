import { ABILITIES, ALL_ABILITIES, MAX_ABILITIES, STARTING_ABILITY } from './abilities';
import { ALL_BLESSINGS, combineMods, readingSide, type Reading } from './blessings';
import { DIFFICULTIES, STARTER_DECKS, type DeckId, type Difficulty } from './decks';
import { CATALOG, instantiate, type CardTemplate } from './cards';
import { createCombat } from './combat';
import { canUpgrade, upgradeCard } from './describe';
import { ENEMIES, bossForFloor, getEnemy, scaledStats } from './enemies';
import { nextRandom, shuffle } from './rng';
import type { AbilityId, Card, CombatState } from './types';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export type NodeKind = 'duel' | 'tavern' | 'shop' | 'event' | 'boss';
export type EventId = 'apuesta' | 'pacto' | 'duplicador' | 'mesa';

export interface PathOption {
  kind: NodeKind;
  enemyId?: string;
  eventId?: EventId;
}

/** Un nodo de la ruta: 1 opción (encuentro fijo) o 2 (bifurcación). */
export interface RouteNode {
  options: PathOption[];
}

export interface ShopOffer {
  card: Card;
  price: number;
}

export type Screen =
  | { kind: 'combat'; combat: CombatState }
  | { kind: 'reward'; options: Card[]; chipsGained: number }
  | { kind: 'tarot'; options: Reading[]; chipsGained: number; abilityGained: AbilityId | null }
  | { kind: 'path'; options: PathOption[] }
  | { kind: 'tavern' }
  | { kind: 'shop'; offers: ShopOffer[]; bought: boolean; removed: boolean; abilityOffer: { id: AbilityId; price: number } | null }
  | { kind: 'event'; eventId: EventId; result: string | null }
  | { kind: 'gameover' }
  | { kind: 'runWon' };

export interface RunPlayer {
  name: string;
  hp: number;
  maxHp: number;
  chips: number;
  deck: Card[];
  abilities: AbilityId[];
  blessings: Reading[];
}

export interface RunStats {
  cardsPlayed: number;
  maxDamage: number;
  combatsWon: number;
  bossesDefeated: number;
  blackjacks: number;
  /** Veces jugada cada plantilla de carta. */
  plays: Record<string, number>;
}

export interface RunState {
  rng: number;
  nextUid: number;
  floor: number;
  /** Nodos completados en el piso actual (= índice del nodo actual en la ruta). */
  step: number;
  route: RouteNode[];
  player: RunPlayer;
  stats: RunStats;
  screen: Screen;
  deckId: DeckId;
  difficulty: Difficulty;
  /** El final de la partida ya se volcó a las estadísticas persistentes. */
  recorded: boolean;
}

export interface RunOptions {
  deckId?: DeckId;
  difficulty?: Difficulty;
  name?: string;
}

export const FLOORS = 3;
export const NODES_PER_FLOOR = 5; // el último es el Jefe
export const FLOOR_NAMES = ['LA BODEGA', 'EL SALON VIP', 'LA BOVEDA DEL CRUPIER'];
export const TAVERN_HEAL = 25;
export const REMOVE_PRICE = 15;
export const MIN_DECK = 8;
export const PRICES = { common: 6, special: 12, rare: 20, tarot: 30 } as const;

export const EVENTS: Record<EventId, { title: string; text: string; accept: string }> = {
  apuesta: {
    title: 'APUESTA A CIEGAS',
    text: 'UN TAHÚR DESLIZA UNA CARTA TAPADA SOBRE EL PAÑO. 15 MONEDAS Y ES TUYA. JURA QUE ES RARA.',
    accept: 'PAGAR 15',
  },
  pacto: {
    title: 'PACTO DE SANGRE',
    text: 'UNA SOMBRA TE OFRECE PURGAR TU MAZO. PIERDES 15 PV MÁXIMOS Y QUEMA TUS 2 CARTAS MÁS DÉBILES.',
    accept: 'SELLAR PACTO',
  },
  duplicador: {
    title: 'EL DUPLICADOR',
    text: 'UN ESPEJO ANTIGUO CLONA LO QUE LE MUESTRES. ELIGE UNA CARTA DE TU MAZO Y OBTÉN UNA COPIA.',
    accept: 'ELEGIR CARTA',
  },
  mesa: {
    title: 'MESA ABANDONADA',
    text: 'ENTRE SILLAS ROTAS BRILLA UNA FICHA EXTRAÑA. SI NO TIENES LUGAR PARA ELLA, LA VENDES POR 20 MONEDAS.',
    accept: 'TOMARLA',
  },
};

const BLIND_BET_COST = 15;
const PACT_HP = 15;

// ---------------------------------------------------------------------------
// Helpers de RNG puros sobre el RunState (operan sobre copias)
// ---------------------------------------------------------------------------

function rand(r: RunState): number {
  const [v, next] = nextRandom(r.rng);
  r.rng = next;
  return v;
}

function pick<T>(r: RunState, items: readonly T[]): T {
  return items[Math.floor(rand(r) * items.length)];
}

function pickDistinct<T>(r: RunState, items: readonly T[], n: number): T[] {
  const [shuffled, next] = shuffle(items, r.rng);
  r.rng = next;
  return shuffled.slice(0, n);
}

function uid(r: RunState): string {
  return `c${r.nextUid++}`;
}

function cloneRun(r: RunState): RunState {
  return {
    ...r,
    player: { ...r.player, deck: [...r.player.deck], abilities: [...r.player.abilities], blessings: [...r.player.blessings] },
    stats: { ...r.stats, plays: { ...r.stats.plays } },
  };
}

// ---------------------------------------------------------------------------
// Ruta del piso (generada de antemano)
// ---------------------------------------------------------------------------

const EVENT_IDS = Object.keys(EVENTS) as EventId[];

export function generateRoute(r: RunState): RouteNode[] {
  let lastEnemy: string | null = null;
  const duel = (): PathOption => {
    const enemy = pick(r, ENEMIES.filter((e) => e.id !== lastEnemy));
    lastEnemy = enemy.id;
    return { kind: 'duel', enemyId: enemy.id };
  };
  const event = (): PathOption => ({ kind: 'event', eventId: pick(r, EVENT_IDS) });

  // Tienda y Taberna son escasas: 1 o 2 apariciones por piso en total.
  const maxServices = rand(r) < 0.5 ? 1 : 2;
  let services = 0;
  const service = (): PathOption | null => {
    if (services >= maxServices) return null;
    services++;
    return { kind: rand(r) < 0.5 ? 'shop' : 'tavern' };
  };

  const route: RouteNode[] = [{ options: [duel()] }];
  for (let i = 1; i <= 3; i++) {
    const roll = rand(r);
    if (roll < 0.3) route.push({ options: [duel()] });
    else if (roll < 0.42) route.push({ options: [event()] });
    else if (roll < 0.55) {
      const s = service();
      route.push({ options: [s ?? duel()] });
    } else {
      // Bifurcación: Duelo vs (Servicio | Evento), o Evento vs Servicio.
      const s = rand(r) < 0.6 ? service() : null;
      const a = rand(r) < 0.75 || !s ? duel() : event();
      const b = s ?? (a.kind === 'duel' ? event() : duel());
      route.push({ options: rand(r) < 0.5 ? [a, b] : [b, a] });
    }
  }
  // Garantiza al menos un servicio por piso.
  if (services === 0) {
    const s = service()!;
    const idx = 1 + Math.floor(rand(r) * 3);
    route[idx] = { options: [route[idx].options[0], s] };
  }
  route.push({ options: [{ kind: 'boss', enemyId: bossForFloor(r.floor).id }] });
  return route;
}

// ---------------------------------------------------------------------------
// Creación y combate
// ---------------------------------------------------------------------------

export function createRun(seed: number, opts: RunOptions = {}): RunState {
  const deck = STARTER_DECKS[opts.deckId ?? 'clasico'];
  const r: RunState = {
    rng: seed | 0,
    nextUid: 0,
    floor: 1,
    step: 0,
    route: [],
    player: {
      name: (opts.name ?? 'APOSTADOR').toUpperCase().slice(0, 14) || 'APOSTADOR',
      hp: deck.maxHp,
      maxHp: deck.maxHp,
      chips: deck.coins,
      deck: deck.build('p'),
      abilities: [STARTING_ABILITY],
      blessings: [],
    },
    stats: { cardsPlayed: 0, maxDamage: 0, combatsWon: 0, bossesDefeated: 0, blackjacks: 0, plays: {} },
    screen: { kind: 'tavern' },
    deckId: deck.id,
    difficulty: opts.difficulty ?? 'seguro',
    recorded: false,
  };
  r.route = generateRoute(r);
  return startCombat(r, r.route[0].options[0].enemyId!, false);
}

function startCombat(r: RunState, enemyId: string, isBoss: boolean): RunState {
  const e = getEnemy(enemyId);
  const base = isBoss ? { maxHp: e.maxHp, chips: e.chips } : scaledStats(e, r.floor);
  const diff = DIFFICULTIES[r.difficulty];
  const stats = { maxHp: Math.round(base.maxHp * diff.hpMult), chips: Math.round(base.chips * diff.coinMult) };
  const seed = Math.floor(rand(r) * 2 ** 31);
  const combat = createCombat({
    seed,
    floor: r.floor,
    enemyId,
    isBoss,
    abilities: r.player.abilities,
    player: {
      name: r.player.name,
      maxHp: r.player.maxHp,
      hp: r.player.hp,
      chips: r.player.chips,
      deck: r.player.deck,
      mods: combineMods(r.player.blessings, STARTER_DECKS[r.deckId].mods),
    },
    enemy: { name: e.name, maxHp: stats.maxHp, chips: stats.chips, deck: e.buildDeck(`e${r.nextUid++}-`), ai: e.ai, mods: e.mods },
  });
  r.screen = { kind: 'combat', combat };
  return r;
}

/** Aplica una transición del motor de combate a la pantalla actual. */
export function updateCombat(run: RunState, fn: (c: CombatState) => CombatState): RunState {
  if (run.screen.kind !== 'combat') return run;
  const next = fn(run.screen.combat);
  if (next === run.screen.combat) return run;
  return { ...run, screen: { kind: 'combat', combat: next } };
}

function rewardCards(r: RunState): Card[] {
  const pool = CATALOG.filter((t) => t.rarity !== 'tarot');
  return pickDistinct(r, pool, 3).map((t) => instantiate(t, uid(r)));
}

function randomNewAbility(r: RunState): AbilityId | null {
  if (r.player.abilities.length >= MAX_ABILITIES) return null;
  const pool = ALL_ABILITIES.filter((a) => !r.player.abilities.includes(a));
  return pool.length ? pick(r, pool) : null;
}

/** Tras ganar o perder: cobra el botín y pasa a la recompensa, al Tarot o al fin de la partida. */
export function claimCombat(run: RunState): RunState {
  if (run.screen.kind !== 'combat') return run;
  const c = run.screen.combat;
  if (c.phase !== 'victory' && c.phase !== 'defeat') return run;
  const r = cloneRun(run);
  r.stats.cardsPlayed += c.playerCardsPlayed;
  r.stats.maxDamage = Math.max(r.stats.maxDamage, c.maxDamageDealt);
  r.stats.blackjacks += c.blackjacks;
  for (const [t, n] of Object.entries(c.playerPlays)) r.stats.plays[t] = (r.stats.plays[t] ?? 0) + n;
  if (c.phase === 'defeat') {
    r.player.hp = 0;
    r.screen = { kind: 'gameover' };
    return r;
  }
  const chipsGained = c.player.chips - r.player.chips;
  r.player.hp = c.player.hp;
  r.player.chips = c.player.chips;
  r.stats.combatsWon += 1;
  r.step += 1;

  if (!c.isBoss) {
    r.screen = { kind: 'reward', options: rewardCards(r), chipsGained };
    return r;
  }
  r.stats.bossesDefeated += 1;
  if (r.floor >= FLOORS) {
    r.screen = { kind: 'runWon' };
    return r;
  }
  const abilityGained = randomNewAbility(r);
  if (abilityGained) r.player.abilities.push(abilityGained);
  const owned = r.player.blessings.map((b) => b.id);
  const options: Reading[] = pickDistinct(r, ALL_BLESSINGS.filter((b) => !owned.includes(b)), 2).map((id) => ({ id, reversed: rand(r) < 0.4 }));
  r.screen = { kind: 'tarot', options, chipsGained, abilityGained };
  return r;
}

// ---------------------------------------------------------------------------
// Recompensas, Tarot y camino
// ---------------------------------------------------------------------------

function goToPath(r: RunState): RunState {
  r.screen = { kind: 'path', options: r.route[Math.min(r.step, r.route.length - 1)].options };
  return r;
}

function completeNode(r: RunState): RunState {
  r.step += 1;
  return goToPath(r);
}

/** Elige una carta de la recompensa (o null para SALTAR). */
export function chooseReward(run: RunState, cardId: string | null): RunState {
  if (run.screen.kind !== 'reward') return run;
  const card = cardId ? run.screen.options.find((c) => c.id === cardId) : undefined;
  if (cardId && !card) return run;
  const r = cloneRun(run);
  if (card) r.player.deck.push(card);
  return goToPath(r);
}

/** Lectura obligatoria de Tarot tras un jefe: aplica la carta (al derecho o invertida) y pasa al siguiente piso. */
export function chooseTarot(run: RunState, index: number): RunState {
  if (run.screen.kind !== 'tarot') return run;
  const reading = run.screen.options[index];
  if (!reading) return run;
  const r = cloneRun(run);
  const side = readingSide(reading);
  const p = r.player;
  p.blessings.push(reading);
  if (side.maxHp) {
    p.maxHp = Math.max(20, p.maxHp + side.maxHp);
    p.hp = Math.min(p.hp, p.maxHp);
  }
  if (side.healFull) p.hp = p.maxHp;
  if (side.coins) p.chips += side.coins;
  if (side.purge) {
    const burned = weakestCards(p.deck, side.purge).map((c) => c.id);
    if (p.deck.length - burned.length >= MIN_DECK) p.deck = p.deck.filter((c) => !burned.includes(c.id));
  }
  r.floor += 1;
  r.step = 0;
  r.route = generateRoute(r);
  return goToPath(r);
}

/** Marca que el final de la partida ya se registró en las estadísticas persistentes. */
export function markRecorded(run: RunState): RunState {
  return run.recorded ? run : { ...run, recorded: true };
}

export function isRunOver(run: RunState): boolean {
  return run.screen.kind === 'gameover' || run.screen.kind === 'runWon';
}

export function choosePath(run: RunState, index: number): RunState {
  if (run.screen.kind !== 'path') return run;
  const opt = run.screen.options[index];
  if (!opt) return run;
  const r = cloneRun(run);
  switch (opt.kind) {
    case 'duel':
      return startCombat(r, opt.enemyId!, false);
    case 'boss':
      return startCombat(r, opt.enemyId ?? bossForFloor(r.floor).id, true);
    case 'tavern':
      r.screen = { kind: 'tavern' };
      return r;
    case 'event':
      r.screen = { kind: 'event', eventId: opt.eventId ?? pick(r, EVENT_IDS), result: null };
      return r;
    case 'shop': {
      const pool: CardTemplate[] = CATALOG.filter((t) => t.rarity !== 'tarot' || rand(r) < 0.35);
      const offers = pickDistinct(r, pool, 3).map((t) => ({ card: instantiate(t, uid(r)), price: PRICES[t.rarity] }));
      const ab = randomNewAbility(r);
      r.screen = { kind: 'shop', offers, bought: false, removed: false, abilityOffer: ab ? { id: ab, price: ABILITIES[ab].price } : null };
      return r;
    }
  }
}

// ---------------------------------------------------------------------------
// Taberna
// ---------------------------------------------------------------------------

export function tavernRest(run: RunState): RunState {
  if (run.screen.kind !== 'tavern') return run;
  const r = cloneRun(run);
  r.player.hp = Math.min(r.player.maxHp, r.player.hp + TAVERN_HEAL);
  return completeNode(r);
}

export function tavernUpgrade(run: RunState, cardId: string): RunState {
  if (run.screen.kind !== 'tavern') return run;
  const idx = run.player.deck.findIndex((c) => c.id === cardId);
  if (idx < 0 || !canUpgrade(run.player.deck[idx])) return run;
  const r = cloneRun(run);
  r.player.deck[idx] = upgradeCard(r.player.deck[idx]);
  return completeNode(r);
}

export function tavernDuplicate(run: RunState, cardId: string): RunState {
  if (run.screen.kind !== 'tavern') return run;
  const card = run.player.deck.find((c) => c.id === cardId);
  if (!card) return run;
  const r = cloneRun(run);
  r.player.deck.push({ ...card, id: uid(r) });
  return completeNode(r);
}

// ---------------------------------------------------------------------------
// Tienda clandestina
// ---------------------------------------------------------------------------

export function shopBuy(run: RunState, cardId: string): RunState {
  if (run.screen.kind !== 'shop' || run.screen.bought) return run;
  const offer = run.screen.offers.find((o) => o.card.id === cardId);
  if (!offer || run.player.chips < offer.price) return run;
  const r = cloneRun(run);
  r.player.chips -= offer.price;
  r.player.deck.push(offer.card);
  r.screen = { ...run.screen, bought: true, offers: run.screen.offers.filter((o) => o !== offer) };
  return r;
}

export function shopBuyAbility(run: RunState): RunState {
  if (run.screen.kind !== 'shop' || !run.screen.abilityOffer) return run;
  const { id, price } = run.screen.abilityOffer;
  if (run.player.chips < price || run.player.abilities.length >= MAX_ABILITIES) return run;
  const r = cloneRun(run);
  r.player.chips -= price;
  r.player.abilities.push(id);
  r.screen = { ...run.screen, abilityOffer: null };
  return r;
}

export function canRemoveCard(run: RunState): boolean {
  return run.screen.kind === 'shop' && !run.screen.removed && run.player.chips >= REMOVE_PRICE && run.player.deck.length > MIN_DECK;
}

export function shopRemove(run: RunState, cardId: string): RunState {
  if (run.screen.kind !== 'shop' || !canRemoveCard(run)) return run;
  if (!run.player.deck.some((c) => c.id === cardId)) return run;
  const r = cloneRun(run);
  r.player.chips -= REMOVE_PRICE;
  r.player.deck = r.player.deck.filter((c) => c.id !== cardId);
  r.screen = { ...run.screen, removed: true };
  return r;
}

export function leaveShop(run: RunState): RunState {
  if (run.screen.kind !== 'shop') return run;
  return completeNode(cloneRun(run));
}

// ---------------------------------------------------------------------------
// Eventos misteriosos
// ---------------------------------------------------------------------------

/** Las 2 cartas comunes de menor valor (objetivo del Pacto de Sangre). */
export function weakestCards(deck: readonly Card[], n = 2): Card[] {
  return deck
    .filter((c) => c.rarity === 'common')
    .sort((a, b) => a.value - b.value || a.id.localeCompare(b.id))
    .slice(0, n);
}

/** Por qué no se puede aceptar el evento (null si se puede). */
export function eventBlocker(run: RunState): string | null {
  if (run.screen.kind !== 'event') return 'NO HAY EVENTO';
  if (run.screen.result) return 'YA RESUELTO';
  const p = run.player;
  switch (run.screen.eventId) {
    case 'apuesta':
      return p.chips < BLIND_BET_COST ? `NECESITAS ${BLIND_BET_COST} MONEDAS` : null;
    case 'pacto':
      if (p.maxHp <= PACT_HP + 10) return 'NO TE QUEDA VIDA PARA PACTAR';
      return p.deck.length - 2 < MIN_DECK || weakestCards(p.deck).length < 2 ? 'TU MAZO ES DEMASIADO CHICO' : null;
    default:
      return null;
  }
}

/** Acepta el evento. El Duplicador necesita `cardId`. */
export function eventAccept(run: RunState, cardId?: string): RunState {
  if (run.screen.kind !== 'event' || eventBlocker(run)) return run;
  const r = cloneRun(run);
  const p = r.player;
  let result = '';
  switch (run.screen.eventId) {
    case 'apuesta': {
      p.chips -= BLIND_BET_COST;
      const card = instantiate(pick(r, CATALOG.filter((t) => t.rarity === 'rare')), uid(r));
      p.deck.push(card);
      result = `LA CARTA ERA: ${card.name}. YA ESTÁ EN TU MAZO.`;
      break;
    }
    case 'pacto': {
      const burned = weakestCards(p.deck);
      p.deck = p.deck.filter((c) => !burned.some((b) => b.id === c.id));
      p.maxHp -= PACT_HP;
      p.hp = Math.min(p.hp, p.maxHp);
      result = `LA SOMBRA QUEMA ${burned.map((c) => `${c.value}`).join(' Y ')} DE TU MAZO. TUS PV MÁXIMOS BAJAN A ${p.maxHp}.`;
      break;
    }
    case 'duplicador': {
      const card = p.deck.find((c) => c.id === cardId);
      if (!card) return run;
      p.deck.push({ ...card, id: uid(r) });
      result = `EL ESPEJO TE DEVUELVE UNA COPIA EXACTA.`;
      break;
    }
    case 'mesa': {
      const ab = randomNewAbility(r);
      if (ab) {
        p.abilities.push(ab);
        result = `CONSEGUISTE LA FICHA ACTIVA: ${ABILITIES[ab].name}.`;
      } else {
        p.chips += 20;
        result = 'NO TIENES LUGAR: LA VENDES POR 20 MONEDAS.';
      }
      break;
    }
  }
  r.screen = { ...run.screen, result };
  return r;
}

/** Sale del evento (aceptado o no) hacia el siguiente nodo. */
export function leaveEvent(run: RunState): RunState {
  if (run.screen.kind !== 'event') return run;
  return completeNode(cloneRun(run));
}

