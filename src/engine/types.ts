export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs' | 'none';

export type Rarity = 'common' | 'special' | 'rare' | 'tarot';

export type CardEffect =
  | { type: 'heal'; amount: number } // al jugarse
  | { type: 'shield'; amount: number } // al jugarse
  | { type: 'chips'; amount: number } // al jugarse
  | { type: 'bonusDamage'; amount: number } // al ganar la mano
  | { type: 'lifesteal' } // al ganar la mano
  | { type: 'flexAce' } // valor 11 o 1
  | { type: 'mirror' } // copia el valor de la última carta rival
  | { type: 'burn' } // descarta la última carta rival
  | { type: 'dice'; sides: number } // valor aleatorio
  | { type: 'bustLimit'; limit: number } // cambia el límite de esta ronda
  | { type: 'deathBlow'; amount: number } // al ganar con 21 exacto
  | { type: 'breakShield' }; // rompe el escudo rival

export interface Card {
  /** Id único de esta copia. */
  id: string;
  /** Id de la plantilla del catálogo (o `suit-valor` para las normales). */
  templateId: string;
  suit: Suit;
  /** Valor base que suma al puntaje (puede ser negativo). */
  value: number;
  rarity: Rarity;
  name?: string;
  effect?: CardEffect;
  /** Nivel de mejora (taberna). */
  level?: number;
  /** Valor resuelto al jugarse (espejo, dado). Solo existe mientras está en mano. */
  runtimeValue?: number;
  /** Dueño original si la carta cambió de mano (Intercambio). Solo en mano. */
  owner?: Side;
}

/** Modificadores de reglas permanentes (Tarot del jugador o regla pasiva de un jefe). */
export interface Mods {
  /** Bonus extra por palo (se suma al +1 base). */
  suitBonus?: Partial<Record<Exclude<Suit, 'none'>, number>>;
  /** Gana los empates infligiendo este daño. */
  tieDamage?: number;
  /** Límite de bust base de cada ronda. */
  baseLimit?: number;
  /** Escudo con el que empieza cada ronda. */
  startShield?: number;
  /** Su primera carta de cada ronda se juega boca abajo. */
  blindFirst?: boolean;
  /** Escudo extra solo en la primera ronda de cada combate. */
  firstRoundShield?: number;
}

export type AbilityId = 'doubleDown' | 'swap' | 'peek' | 'bustInsurance' | 'recycle' | 'emergencyShield';

export interface AbilityState {
  id: AbilityId;
  /** Ya se usó en este combate (solo las de 1 uso por combate). */
  used: boolean;
}

export interface RoundFlags {
  doubleDown: boolean;
  insurance: boolean;
  peek: boolean;
}

export type Side = 'player' | 'enemy';

export type CombatantStatus = 'waiting' | 'playing' | 'thinking' | 'stood' | 'bust';

export interface AiProfile {
  /** Si va perdiendo, sigue pidiendo mientras su total sea <= risk. */
  risk: number;
}

export interface Combatant {
  side: Side;
  name: string;
  hp: number;
  maxHp: number;
  /** Escudo de la ronda: absorbe daño antes que los PV. Se reinicia cada ronda. */
  shield: number;
  chips: number;
  /** Límite para pasarse en esta ronda (21 salvo efectos). */
  bustLimit: number;
  drawPile: Card[];
  hand: Card[];
  discardPile: Card[];
  status: CombatantStatus;
  ai: AiProfile;
  mods: Mods;
  /** Carta jugada boca abajo (Crupier Ciega) hasta que ambos se planten. */
  hiddenCardId: string | null;
}

export type Phase = 'round_start' | 'player_turn' | 'enemy_turn' | 'round_over' | 'victory' | 'defeat';

export type GameEvent =
  | { type: 'round_start'; round: number }
  | { type: 'draw'; side: Side; card: Card }
  | { type: 'value'; side: Side; card: Card; value: number }
  | { type: 'reshuffle'; side: Side }
  | { type: 'heal'; side: Side; amount: number }
  | { type: 'shield'; side: Side; amount: number }
  | { type: 'chips'; side: Side; amount: number }
  | { type: 'burn'; side: Side; card: Card }
  | { type: 'limit'; side: Side; limit: number }
  | { type: 'breakShield'; side: Side; amount: number }
  | { type: 'bust'; side: Side }
  | { type: 'stand'; side: Side; auto: boolean }
  | { type: 'damage'; side: Side; amount: number; absorbed: number }
  | { type: 'ability'; id: AbilityId }
  | { type: 'swap'; given: Card; taken: Card }
  | { type: 'recycle'; card: Card }
  | { type: 'peek'; card: Card }
  | { type: 'reveal'; card: Card }
  | { type: 'tieBreak'; side: Side }
  | { type: 'tie' }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface RoundResult {
  playerScore: number;
  enemyScore: number;
  winner: Side | 'tie';
  /** Diferencia de puntaje. */
  base: number;
  /** Daño extra por tréboles y efectos. */
  bonus: number;
  /** Daño total (base + bonus). */
  damage: number;
  /** Parte absorbida por el escudo. */
  absorbed: number;
  /** Se aplicó Double Down. */
  doubled: boolean;
  /** El empate lo ganó alguien por regla. */
  tieBreak: boolean;
}

export interface CombatState {
  floor: number;
  enemyId: string;
  isBoss: boolean;
  round: number;
  phase: Phase;
  player: Combatant;
  enemy: Combatant;
  /** Estado del RNG determinista (mulberry32). */
  rng: number;
  /** Eventos producidos por la última acción (para sonido/animación). */
  events: GameEvent[];
  seq: number;
  lastResult: RoundResult | null;
  abilities: AbilityState[];
  flags: RoundFlags;
  /** Estadísticas del combate. */
  playerCardsPlayed: number;
  maxDamageDealt: number;
  /** Veces que se jugó cada plantilla de carta del jugador. */
  playerPlays: Record<string, number>;
  /** Manos del jugador terminadas con exactamente 21. */
  blackjacks: number;
}

export interface CombatantSetup {
  name: string;
  maxHp: number;
  hp?: number;
  chips?: number;
  deck: Card[];
  ai?: AiProfile;
  mods?: Mods;
}

export interface CreateCombatOptions {
  seed: number;
  floor?: number;
  enemyId?: string;
  isBoss?: boolean;
  player: CombatantSetup;
  enemy: CombatantSetup;
  abilities?: AbilityId[];
  /** false para mantener el orden de los mazos (útil en tests). */
  shuffle?: boolean;
}
