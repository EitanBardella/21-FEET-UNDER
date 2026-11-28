import { ABILITIES, EMERGENCY_SHIELD, INSURANCE_SCORE } from './abilities';
import { effectAmount, suitBonus } from './describe';
import { nextRandom, shuffle } from './rng';
import { BUST_LIMIT, cardValue, finalScore, handTotal } from './scoring';
import type { AbilityId, Card, Combatant, CombatantSetup, CombatState, CreateCombatOptions, Side } from './types';

export const DEFAULT_AI = { risk: 17 };

// ---------------------------------------------------------------------------
// Creación
// ---------------------------------------------------------------------------

export function createCombat(opts: CreateCombatOptions): CombatState {
  let rng = opts.seed | 0;
  const build = (side: Side, setup: CombatantSetup): Combatant => {
    let pile = setup.deck.map(cleanCard);
    if (opts.shuffle !== false) [pile, rng] = shuffle(pile, rng);
    const mods = setup.mods ?? {};
    return {
      side,
      name: setup.name,
      maxHp: setup.maxHp,
      hp: setup.hp ?? setup.maxHp,
      shield: 0,
      chips: setup.chips ?? 0,
      bustLimit: mods.baseLimit ?? BUST_LIMIT,
      drawPile: pile,
      hand: [],
      discardPile: [],
      status: 'waiting',
      ai: setup.ai ?? DEFAULT_AI,
      mods,
      hiddenCardId: null,
    };
  };
  const player = build('player', opts.player);
  const enemy = build('enemy', opts.enemy);
  return {
    floor: opts.floor ?? 1,
    enemyId: opts.enemyId ?? 'enemy',
    isBoss: opts.isBoss ?? false,
    round: 0,
    phase: 'round_start',
    player,
    enemy,
    rng,
    events: [],
    seq: 0,
    lastResult: null,
    abilities: (opts.abilities ?? []).map((id) => ({ id, used: false })),
    flags: { doubleDown: false, insurance: false, peek: false },
    playerCardsPlayed: 0,
    maxDamageDealt: 0,
    playerPlays: {},
    blackjacks: 0,
  };
}

// ---------------------------------------------------------------------------
// Helpers internos (operan sobre una copia ya clonada)
// ---------------------------------------------------------------------------

export const other = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

/** Quita los datos que solo existen mientras la carta está en mano. */
function cleanCard(c: Card): Card {
  if (c.runtimeValue === undefined && c.owner === undefined) return c;
  const { runtimeValue: _r, owner: _o, ...rest } = c;
  return rest;
}

/** Manda una carta al descarte de su dueño original. */
function discard(s: CombatState, holder: Side, card: Card) {
  s[card.owner ?? holder].discardPile.push(cleanCard(card));
}

function cloneCombatant(c: Combatant): Combatant {
  return { ...c, drawPile: [...c.drawPile], hand: [...c.hand], discardPile: [...c.discardPile] };
}

function clone(s: CombatState): CombatState {
  return {
    ...s,
    player: cloneCombatant(s.player),
    enemy: cloneCombatant(s.enemy),
    abilities: s.abilities.map((a) => ({ ...a })),
    flags: { ...s.flags },
    events: [],
    seq: s.seq + 1,
  };
}

export function isTurnOver(c: Combatant): boolean {
  return c.status === 'stood' || c.status === 'bust';
}

export function combatantTotal(c: Combatant): number {
  return handTotal(c.hand, c.bustLimit);
}

/** Puntaje final del combatiente (aplica el Seguro contra Bust del jugador). */
export function combatantScore(c: Combatant, s?: CombatState): number {
  const score = finalScore(c.hand, c.bustLimit);
  if (c.side === 'player' && s?.flags.insurance && combatantTotal(c) > c.bustLimit) return INSURANCE_SCORE;
  return score;
}

/** Bonus de palo de una carta para su dueño (base + mejoras + Tarot/regla). */
export function suitBonusFor(c: Combatant, card: Card): number {
  if (card.suit === 'none') return 0;
  return Math.max(0, suitBonus(card) + (c.mods.suitBonus?.[card.suit] ?? 0));
}

function heal(s: CombatState, side: Side, amount: number) {
  const c = s[side];
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + amount);
  if (c.hp > before) s.events.push({ type: 'heal', side, amount: c.hp - before });
}

function addShield(s: CombatState, side: Side, amount: number) {
  if (amount <= 0) return;
  s[side].shield += amount;
  s.events.push({ type: 'shield', side, amount });
}

function addChips(s: CombatState, side: Side, amount: number) {
  if (amount <= 0) return;
  s[side].chips += amount;
  s.events.push({ type: 'chips', side, amount });
}

/** Aplica daño: primero al escudo, después a los PV. Devuelve lo absorbido. */
function applyDamage(s: CombatState, side: Side, damage: number): number {
  const c = s[side];
  const absorbed = Math.min(c.shield, damage);
  c.shield -= absorbed;
  const hpLoss = damage - absorbed;
  c.hp = Math.max(0, c.hp - hpLoss);
  s.events.push({ type: 'damage', side, amount: hpLoss, absorbed });
  return absorbed;
}

function ensureDrawPile(s: CombatState, side: Side): boolean {
  const c = s[side];
  if (c.drawPile.length > 0) return true;
  if (c.discardPile.length === 0) return false;
  const [pile, rng] = shuffle(c.discardPile, s.rng);
  s.rng = rng;
  c.drawPile = pile;
  c.discardPile = [];
  s.events.push({ type: 'reshuffle', side });
  return true;
}

/** Roba una carta y aplica efectos de palo y especiales. */
function drawInto(s: CombatState, side: Side): Card | null {
  const c = s[side];
  const opp = s[other(side)];
  if (!ensureDrawPile(s, side)) return null;
  const card: Card = { ...c.drawPile.shift()! };
  if (side === 'player') {
    s.flags.peek = false;
    s.playerCardsPlayed += 1;
    s.playerPlays = { ...s.playerPlays, [card.templateId]: (s.playerPlays[card.templateId] ?? 0) + 1 };
  }

  // Valores resueltos al jugarse
  if (card.effect?.type === 'mirror') {
    const last = opp.hand[opp.hand.length - 1];
    card.runtimeValue = last ? (last.effect?.type === 'flexAce' ? 11 : cardValue(last)) : 0;
  } else if (card.effect?.type === 'dice') {
    const [r, rng] = nextRandom(s.rng);
    s.rng = rng;
    card.runtimeValue = 1 + Math.floor(r * card.effect.sides);
  }

  c.hand.push(card);
  s.events.push({ type: 'draw', side, card });
  if (card.runtimeValue !== undefined) s.events.push({ type: 'value', side, card, value: card.runtimeValue });

  // Efecto base del palo
  const sb = suitBonusFor(c, card);
  if (card.suit === 'hearts') heal(s, side, sb);
  else if (card.suit === 'spades') addShield(s, side, sb);
  else if (card.suit === 'diamonds') addChips(s, side, sb);

  // Efecto especial al jugarse
  const e = card.effect;
  if (e) {
    switch (e.type) {
      case 'heal':
        heal(s, side, effectAmount(card));
        break;
      case 'shield':
        addShield(s, side, effectAmount(card));
        break;
      case 'chips':
        addChips(s, side, effectAmount(card));
        break;
      case 'burn': {
        const burned = opp.hand.pop();
        if (burned) {
          if (opp.hiddenCardId === burned.id) opp.hiddenCardId = null;
          discard(s, opp.side, burned);
          s.events.push({ type: 'burn', side, card: burned });
        }
        break;
      }
      case 'bustLimit':
        c.bustLimit = Math.max(c.bustLimit, e.limit);
        s.events.push({ type: 'limit', side, limit: c.bustLimit });
        break;
      case 'breakShield':
        if (opp.shield > 0) {
          s.events.push({ type: 'breakShield', side: opp.side, amount: opp.shield });
          opp.shield = 0;
        }
        break;
    }
  }
  return card;
}

/** Tras cambiar la mano: bust si supera el límite, plantado automático al alcanzarlo justo. */
function settleHand(s: CombatState, side: Side): boolean {
  const c = s[side];
  const total = combatantTotal(c);
  if (total > c.bustLimit) {
    c.status = 'bust';
    s.events.push({ type: 'bust', side });
    return true;
  }
  if (total === c.bustLimit) {
    c.status = 'stood';
    s.events.push({ type: 'stand', side, auto: true });
    return true;
  }
  return false;
}

function stand(s: CombatState, side: Side, auto = false) {
  s[side].status = 'stood';
  s.events.push({ type: 'stand', side, auto });
}

function beginEnemyTurn(s: CombatState) {
  s.phase = 'enemy_turn';
  s.enemy.status = 'thinking';
}

/** Daño extra del ganador: tréboles, cartas de daño y La Muerte. */
export function winBonus(c: Combatant): number {
  let bonus = 0;
  const exact21 = combatantTotal(c) === 21;
  for (const card of c.hand) {
    if (card.suit === 'clubs') bonus += suitBonusFor(c, card);
    if (card.effect?.type === 'bonusDamage') bonus += effectAmount(card);
    if (card.effect?.type === 'deathBlow' && exact21) bonus += effectAmount(card);
  }
  return bonus;
}

// ---------------------------------------------------------------------------
// Acciones públicas
// ---------------------------------------------------------------------------

/** Descarta las manos anteriores; el rival muestra su carta y luego roba el jugador. */
export function startRound(state: CombatState): CombatState {
  if (state.phase !== 'round_start' && state.phase !== 'round_over') return state;
  const s = clone(state);
  for (const side of ['player', 'enemy'] as const) {
    const c = s[side];
    for (const card of c.hand) discard(s, side, card);
    c.hand = [];
    c.shield = 0;
    c.bustLimit = c.mods.baseLimit ?? BUST_LIMIT;
    c.hiddenCardId = null;
  }
  s.flags = { doubleDown: false, insurance: false, peek: false };
  s.round += 1;
  s.lastResult = null;
  s.phase = 'player_turn';
  s.player.status = 'playing';
  s.enemy.status = 'waiting';
  s.events.push({ type: 'round_start', round: s.round });
  for (const side of ['enemy', 'player'] as const) {
    const m = s[side].mods;
    addShield(s, side, (m.startShield ?? 0) + (s.round === 1 ? (m.firstRoundShield ?? 0) : 0));
  }
  const first = drawInto(s, 'enemy');
  if (first && s.enemy.mods.blindFirst) s.enemy.hiddenCardId = first.id;
  drawInto(s, 'player');
  return s;
}

export function playerHit(state: CombatState): CombatState {
  if (state.phase !== 'player_turn') return state;
  const s = clone(state);
  const card = drawInto(s, 'player');
  if (!card) {
    stand(s, 'player', true);
    beginEnemyTurn(s);
    return s;
  }
  if (settleHand(s, 'player')) beginEnemyTurn(s);
  return s;
}

export function playerStand(state: CombatState): CombatState {
  if (state.phase !== 'player_turn') return state;
  const s = clone(state);
  stand(s, 'player');
  beginEnemyTurn(s);
  return s;
}

/** Decisión de la IA del rival. */
export function shouldEnemyHit(total: number, playerScore: number, playerBust: boolean, limit = BUST_LIMIT, risk = DEFAULT_AI.risk): boolean {
  if (playerBust) return total <= 0; // ya gana con cualquier puntaje > 0
  if (total <= limit - 10) return true; // ninguna carta normal lo pasa
  if (total < playerScore) return total <= risk + (limit - BUST_LIMIT); // va perdiendo: arriesga según su perfil
  if (total === playerScore) return total <= risk - 3 + (limit - BUST_LIMIT); // empate bajo: intenta ganar
  return false; // va ganando
}

/** Un paso del turno del rival (robar o plantarse). La UI lo llama con pausas. */
export function enemyStep(state: CombatState): CombatState {
  if (state.phase !== 'enemy_turn' || isTurnOver(state.enemy)) return state;
  const s = clone(state);
  const e = s.enemy;
  // Con Seguro activo, el bust del jugador vale 15: el rival lo trata como puntaje normal.
  const pBust = s.player.status === 'bust' && !s.flags.insurance;
  if (shouldEnemyHit(combatantTotal(e), combatantScore(s.player, s), pBust, e.bustLimit, e.ai.risk)) {
    const card = drawInto(s, 'enemy');
    if (!card) stand(s, 'enemy', true);
    else settleHand(s, 'enemy');
  } else {
    stand(s, 'enemy');
  }
  return s;
}

/** Compara puntajes y aplica el daño (diferencia + bonus) al perdedor. */
export function resolveRound(state: CombatState): CombatState {
  if (state.phase !== 'enemy_turn' || !isTurnOver(state.enemy)) return state;
  const s = clone(state);

  // La carta oculta se revela cuando ambos se plantaron.
  if (s.enemy.hiddenCardId) {
    const hidden = s.enemy.hand.find((c) => c.id === s.enemy.hiddenCardId);
    s.enemy.hiddenCardId = null;
    if (hidden) s.events.push({ type: 'reveal', card: hidden });
  }

  if (s.player.status !== 'bust' && combatantTotal(s.player) === 21) s.blackjacks += 1;
  const playerScore = combatantScore(s.player, s);
  const enemyScore = combatantScore(s.enemy, s);
  const base = Math.abs(playerScore - enemyScore);
  let winner: Side | 'tie' = 'tie';
  let bonus = 0;
  let absorbed = 0;
  let doubled = false;
  let tieBreak = false;

  if (playerScore !== enemyScore) {
    winner = playerScore > enemyScore ? 'player' : 'enemy';
    bonus = winBonus(s[winner]);
  } else {
    // Empate: gana quien tenga la regla de desempate (si la tienen ambos, se anula).
    const pTie = s.player.mods.tieDamage ?? 0;
    const eTie = s.enemy.mods.tieDamage ?? 0;
    if (pTie > 0 !== eTie > 0) {
      winner = pTie > 0 ? 'player' : 'enemy';
      bonus = winner === 'player' ? pTie : eTie;
      tieBreak = true;
      s.events.push({ type: 'tieBreak', side: winner });
    }
  }

  let damage = 0;
  if (winner !== 'tie') {
    damage = (tieBreak ? 0 : base) + bonus;
    if (winner === 'player' && s.flags.doubleDown) {
      damage *= 2;
      doubled = true;
    }
    absorbed = applyDamage(s, other(winner), damage);
    if (winner === 'player') s.maxDamageDealt = Math.max(s.maxDamageDealt, damage);
    if (s[winner].hand.some((c) => c.effect?.type === 'lifesteal')) heal(s, winner, Math.ceil(damage / 2));
  } else {
    s.events.push({ type: 'tie' });
  }

  s.lastResult = {
    playerScore,
    enemyScore,
    winner,
    base: winner === 'tie' || tieBreak ? 0 : base,
    bonus,
    damage,
    absorbed,
    doubled,
    tieBreak,
  };

  if (s.enemy.hp <= 0) {
    s.phase = 'victory';
    s.player.chips += s.enemy.chips;
    s.events.push({ type: 'victory' });
  } else if (s.player.hp <= 0) {
    s.phase = 'defeat';
    s.events.push({ type: 'defeat' });
  } else {
    s.phase = 'round_over';
  }
  return s;
}

// ---------------------------------------------------------------------------
// Fichas activas
// ---------------------------------------------------------------------------

/** Si la ficha se puede activar ahora (y por qué no, para la UI). */
export function abilityBlocker(state: CombatState, id: AbilityId): string | null {
  const slot = state.abilities.find((a) => a.id === id);
  if (!slot) return 'NO LA TIENES';
  const info = ABILITIES[id];
  if (info.usage === 'combat' && slot.used) return 'YA USADA EN ESTE COMBATE';
  if (state.phase !== 'player_turn') return 'SOLO EN TU TURNO';
  if (info.usage === 'coins' && state.player.chips < info.cost) return `NECESITAS ${info.cost} MONEDAS`;
  const p = state.player;
  switch (id) {
    case 'doubleDown':
      return state.flags.doubleDown ? 'YA ACTIVA' : null;
    case 'bustInsurance':
      return state.flags.insurance ? 'YA ACTIVO' : null;
    case 'swap':
      return p.hand.length === 0 || state.enemy.hand.length === 0 ? 'FALTAN CARTAS' : null;
    case 'recycle':
      return p.hand.length === 0 ? 'NO TIENES CARTAS' : null;
    case 'peek':
      if (state.flags.peek) return 'YA LA ESTAS VIENDO';
      return p.drawPile.length === 0 && p.discardPile.length === 0 ? 'MAZO VACIO' : null;
    default:
      return null;
  }
}

export function activateAbility(state: CombatState, id: AbilityId): CombatState {
  if (abilityBlocker(state, id)) return state;
  const s = clone(state);
  const info = ABILITIES[id];
  const slot = s.abilities.find((a) => a.id === id)!;
  if (info.usage === 'combat') slot.used = true;
  else s.player.chips -= info.cost;
  s.events.push({ type: 'ability', id });
  const p = s.player;
  const e = s.enemy;

  switch (id) {
    case 'doubleDown':
      s.flags.doubleDown = true;
      break;
    case 'bustInsurance':
      s.flags.insurance = true;
      break;
    case 'emergencyShield':
      addShield(s, 'player', EMERGENCY_SHIELD);
      break;
    case 'peek':
      ensureDrawPile(s, 'player');
      s.flags.peek = true;
      s.events.push({ type: 'peek', card: p.drawPile[0] });
      break;
    case 'recycle': {
      const card = p.hand.pop()!;
      discard(s, 'player', card);
      s.events.push({ type: 'recycle', card });
      break;
    }
    case 'swap': {
      const mine = p.hand.pop()!;
      const theirs = e.hand.pop()!;
      if (e.hiddenCardId === theirs.id) e.hiddenCardId = null;
      p.hand.push({ ...theirs, owner: theirs.owner ?? 'enemy' });
      e.hand.push({ ...mine, owner: mine.owner ?? 'player' });
      // Si una carta vuelve a su dueño, deja de estar "prestada".
      for (const c of [p, e]) {
        const last = c.hand[c.hand.length - 1];
        if (last.owner === c.side) c.hand[c.hand.length - 1] = cleanCardKeepValue(last);
      }
      s.events.push({ type: 'swap', given: mine, taken: theirs });
      if (settleHand(s, 'player')) beginEnemyTurn(s);
      break;
    }
  }
  return s;
}

function cleanCardKeepValue(c: Card): Card {
  const { owner: _o, ...rest } = c;
  return rest;
}
