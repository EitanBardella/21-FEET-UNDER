import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ABILITIES,
  BLESSINGS,
  readingSide,
  FLOOR_NAMES,
  NODES_PER_FLOOR,
  activateAbility,
  claimCombat,
  combatantTotal,
  getEnemy,
  playerHit,
  playerStand,
  updateCombat,
  type AbilityId,
  type Combatant,
  type CombatState,
  type RunState,
  type Side,
} from '../engine';
import { sfx } from '../audio/sfx';
import { ROUND_PAUSE_MS, useRunDriver } from '../game/useRun';
import { useApp } from '../game/AppState';
import { Ashtray } from './Ashtray';
import { composePortrait } from './portrait';
import { SettingsButton, TopButton } from './Settings';
import type { Dispatch, SetStateAction } from 'react';
import { AbilityColumn } from './AbilityChips';
import { CharacterPanel, type PanelStatus } from './CharacterPanel';
import { CombatView, dealDelays } from './CombatView';
import { DeckOverlay, sortCards, type DeckSection, type PickMode } from './DeckOverlay';
import { InspectProvider, useInspectHandlers, useInspected } from './inspect';
import { DECK_POS, STAGE_W } from './layout';
import { EventView, PathView, RewardView, ShopView, TarotView, TavernView, pathSign } from './NodeViews';
import { DeckPile } from './Piles';
import { PixelSprite } from './PixelSprite';
import { ScaledCard } from './PlayingCard';
import { COLORS, ENEMY_LOOKS, ICON_PALETTE, NODE_ICONS, STEEL } from './sprites';

interface Float {
  id: number;
  side: Side;
  text: string;
  color: string;
  slot: number;
}

// Layout de la cabecera
const ABILITY_COL_W = 44;
const PLAYER_X = 12 + ABILITY_COL_W + 4;
const PLAYER_W = 296;
const CENTER_X = PLAYER_X + PLAYER_W + 8;
const RIGHT_W = 300;
const RIGHT_X = STAGE_W - 12 - RIGHT_W;
const CENTER_W = RIGHT_X - 8 - CENTER_X;

const FLOAT_POS: Record<Side, { x: number; y: number }> = {
  player: { x: 210, y: 150 },
  enemy: { x: 700, y: 150 },
};

type Overlay = null | { kind: 'view' } | { kind: 'pick'; title: string; pick: PickMode };

interface GameProps {
  run: RunState;
  setRun: Dispatch<SetStateAction<RunState | null>>;
  /** Partida terminada: ir a elegir mazo de nuevo. */
  onNewRun: () => void;
  onMenu: () => void;
}

export function GameScreen(props: GameProps) {
  return (
    <InspectProvider>
      <GameInner {...props} />
    </InspectProvider>
  );
}

function combatStatus(c: Combatant, combat: CombatState): PanelStatus {
  if (c.status === 'bust') return { text: c.side === 'player' && combat.flags.insurance ? 'ASEGURADO' : 'BUST', color: COLORS.blood };
  if (c.status === 'stood') return { text: 'PLANTADO', color: COLORS.gold };
  if (c.side === 'enemy' && combat.phase === 'enemy_turn') return { text: 'PENSANDO', blink: true, color: COLORS.paper };
  if (c.side === 'player' && combat.phase === 'player_turn') return { text: 'TU TURNO', blink: true, color: COLORS.paper };
  return { text: 'ESPERANDO', color: COLORS.paperShade };
}

function GameInner({ run, setRun, onNewRun, onMenu }: GameProps) {
  const { act, skipPause } = useRunDriver(run, setRun);
  const { settings, profile, openSettings } = useApp();
  const playerPortrait = useMemo(() => composePortrait(profile.portrait), [profile.portrait]);
  const { item: inspected, setItem: setInspected } = useInspected();
  const shake = useAnimationControls();
  const [floats, setFloats] = useState<Float[]>([]);
  const [hitKeys, setHitKeys] = useState<Record<Side, number>>({ player: 0, enemy: 0 });
  const [overlay, setOverlay] = useState<Overlay>(null);
  const lastCombat = useRef<CombatState | null>(null);
  const floatId = useRef(0);

  const combat = run.screen.kind === 'combat' ? run.screen.combat : null;

  const addFloat = useCallback((side: Side, text: string, color: string, delay = 0) => {
    setTimeout(() => {
      const id = ++floatId.current;
      setFloats((f) => [...f, { id, side, text, color, slot: f.filter((x) => x.side === side).length }]);
      setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1300);
    }, delay * 1000);
  }, []);

  // Limpiar inspección al cambiar de pantalla o de ronda.
  useEffect(() => {
    setInspected(null);
  }, [run.screen.kind, combat?.round, setInspected]);

  // Sonido y efectos visuales a partir de los eventos del motor de combate.
  useEffect(() => {
    if (!combat || combat === lastCombat.current) return;
    lastCombat.current = combat;
    const delays = dealDelays(combat);
    let t = 0;
    for (const ev of combat.events) {
      const after = t + 0.35;
      switch (ev.type) {
        case 'draw':
          t = delays.get(ev.card.id) ?? 0;
          sfx.slide(t);
          sfx.flip(t + 0.28);
          break;
        case 'value':
          sfx.magic(after);
          addFloat(ev.side, `= ${ev.value}`, COLORS.paper, after);
          break;
        case 'reshuffle':
          sfx.shuffle();
          break;
        case 'heal':
          sfx.heal(after);
          addFloat(ev.side, `+${ev.amount} PV`, COLORS.gold, after);
          break;
        case 'shield':
          sfx.shieldUp(after);
          addFloat(ev.side, `+${ev.amount} ESC`, STEEL, after);
          break;
        case 'chips':
          sfx.coin(after);
          addFloat(ev.side, `+${ev.amount} $`, COLORS.gold, after);
          break;
        case 'burn':
          sfx.burn(after);
          addFloat(ev.side === 'player' ? 'enemy' : 'player', 'QUEMADA', COLORS.blood, after);
          break;
        case 'limit':
          sfx.magic(after);
          addFloat(ev.side, `LIMITE ${ev.limit}`, COLORS.gold, after);
          break;
        case 'breakShield':
          sfx.shieldBreak(after);
          addFloat(ev.side, 'ESCUDO ROTO', STEEL, after);
          break;
        case 'ability':
          sfx.magic();
          addFloat('player', ABILITIES[ev.id].name, COLORS.gold);
          break;
        case 'swap':
          sfx.slide();
          sfx.slide(0.1);
          break;
        case 'recycle':
          sfx.burn(0.1);
          break;
        case 'peek':
          sfx.flip(0.1);
          break;
        case 'reveal':
          sfx.flip();
          addFloat('enemy', 'REVELADA', COLORS.paper);
          break;
        case 'tieBreak':
          addFloat(ev.side, 'DESEMPATE', COLORS.gold);
          break;
        case 'bust':
          sfx.bust(after);
          break;
        case 'stand':
          if (ev.side === 'enemy' || ev.auto) sfx.stand(t + 0.3);
          break;
        case 'damage':
          if (ev.absorbed > 0) {
            sfx.shieldBreak();
            addFloat(ev.side, `BLOQ ${ev.absorbed}`, STEEL);
          }
          if (ev.amount > 0) {
            sfx.damage();
            addFloat(ev.side, `-${ev.amount}`, COLORS.blood, ev.absorbed > 0 ? 0.15 : 0);
            setHitKeys((k) => ({ ...k, [ev.side]: k[ev.side] + 1 }));
            void shake.start({
              x: [0, -10, 9, -7, 6, -3, 2, 0],
              y: [0, 5, -4, 3, -2, 1, 0, 0],
              transition: { duration: 0.45 },
            });
          }
          break;
        case 'victory':
          setTimeout(() => sfx.win(), 500);
          break;
        case 'defeat':
          setTimeout(() => sfx.lose(), 500);
          break;
      }
    }
  }, [combat, addFloat, shake]);

  // ---------- Acciones ----------
  const canAct = combat?.phase === 'player_turn';
  const onHit = useCallback(() => {
    if (!canAct) return;
    sfx.unlock();
    sfx.button();
    sfx.hit();
    act((r) => updateCombat(r, playerHit));
  }, [canAct, act]);
  const onStand = useCallback(() => {
    if (!canAct) return;
    sfx.unlock();
    sfx.button();
    sfx.stand();
    act((r) => updateCombat(r, playerStand));
  }, [canAct, act]);
  const onSkip = useCallback(() => {
    if (combat?.phase !== 'round_over') return;
    sfx.unlock();
    sfx.select();
    skipPause();
  }, [combat?.phase, skipPause]);
  const onClaim = useCallback(() => {
    sfx.button();
    act(claimCombat);
  }, [act]);
  const onAbility = useCallback(
    (id: AbilityId) => {
      sfx.unlock();
      act((r) => updateCombat(r, (c) => activateAbility(c, id)));
    },
    [act],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') return setOverlay(null);
      if (overlay || !combat) return;
      if (k === 'h') onHit();
      else if (k === 's') onStand();
      else if (k === ' ' || k === 'enter') {
        e.preventDefault();
        if (combat.phase === 'round_over') onSkip();
        else if (combat.phase === 'victory' || combat.phase === 'defeat') onClaim();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onHit, onStand, onSkip, onClaim, overlay, combat]);


  const openPicker = useCallback((title: string, pick: PickMode) => {
    setOverlay({
      kind: 'pick',
      title,
      pick: {
        ...pick,
        onConfirm: (c) => {
          pick.onConfirm(c);
          setOverlay(null);
        },
      },
    });
  }, []);

  const deckSections: DeckSection[] = combat
    ? [
        { label: 'EN EL MAZO (ORDEN OCULTO)', cards: sortCards(combat.player.drawPile) },
        { label: 'DESCARTADAS', cards: sortCards(combat.player.discardPile) },
        { label: 'EN TU MANO', cards: combat.player.hand },
      ]
    : [{ label: 'TU MAZO', cards: sortCards(run.player.deck) }];

  const p = combat?.player;
  const floorName = FLOOR_NAMES[(run.floor - 1) % FLOOR_NAMES.length];
  const boss = combat?.isBoss ? getEnemy(combat.enemyId) : null;
  const viewProps = { run, act, openPicker };

  return (
    <motion.div animate={shake} className={`felt felt--floor${run.floor} absolute inset-0 overflow-hidden`}>
      {/* Mesa de 960 centrada; el tapete llega a los bordes y los overlays cubren todo el ancho. */}
      <div className="stage-center">
      {/* ---------- Cabecera ---------- */}
      <AbilityColumn abilities={run.player.abilities} combat={combat} onUse={onAbility} />
      <CharacterPanel
        side="player"
        x={PLAYER_X}
        width={PLAYER_W}
        name={run.player.name}
        hp={p?.hp ?? run.player.hp}
        maxHp={p?.maxHp ?? run.player.maxHp}
        shield={p?.shield ?? 0}
        chips={p?.chips ?? run.player.chips}
        total={p ? combatantTotal(p) : null}
        limit={p?.bustLimit ?? 21}
        bust={p?.status === 'bust'}
        status={p && combat ? combatStatus(p, combat) : { text: 'EXPLORANDO', color: COLORS.paperShade }}
        portraitSeed={7}
        portraitRows={playerPortrait.rows}
        palette={playerPortrait.palette}
        hitKey={hitKeys.player}
      />
      {combat ? <EnemyPanel combat={combat} hitKey={hitKeys.enemy} /> : <FloorTrack run={run} />}

      <div className="absolute top-[12px] flex h-[128px] flex-col items-center justify-between py-[8px] text-center" style={{ left: CENTER_X, width: CENTER_W }}>
        <span className="font-pixel text-[8px] text-paper-shade">
          PISO {run.floor}/3 · {combat ? (combat.isBoss ? `JEFE · RONDA ${combat.round}` : `RONDA ${combat.round}`) : `NODO ${Math.min(run.step + 1, NODES_PER_FLOOR)}/${NODES_PER_FLOOR}`}
        </span>
        <span className="font-pixel text-[12px] leading-tight text-gold drop-shadow-[2px_2px_0_#121417]">{floorName}</span>
        {boss ? (
          <motion.p
            className="font-term text-[16px] leading-[15px] text-blood"
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            REGLA DEL JEFE:
            <br />
            <span className="text-paper">{boss.rule}</span>
          </motion.p>
        ) : (
          <p className="font-term text-[16px] leading-[15px] text-paper/80">
            EL DAÑO ES LA DIFERENCIA DE PUNTAJE
            <br />
            <span className="text-blood">PASARSE DE 21 = 0</span>
          </p>
        )}
        <div className="flex gap-[8px]">
          <TopButton onClick={() => setOverlay({ kind: 'view' })}>VER MAZO</TopButton>
          <SettingsButton onClick={() => openSettings(true)} />
        </div>
      </div>

      {combat && settings.smoking && <Ashtray />}

      {/* ---------- Contenido central según el nodo ---------- */}
      {combat && <CombatView combat={combat} onHit={onHit} onStand={onStand} onOpenDeck={() => setOverlay({ kind: 'view' })} />}
      {!combat && <DeckPile pos={DECK_POS.player} count={run.player.deck.length} label="MAZO" onClick={() => setOverlay({ kind: 'view' })} />}
      {!combat && run.player.blessings.length > 0 && <BlessingStrip run={run} />}
      <AnimatePresence initial={false}>
        {run.screen.kind === 'reward' && <RewardView key={`reward-${run.stats.combatsWon}`} {...viewProps} />}
        {run.screen.kind === 'tarot' && <TarotView key={`tarot-${run.floor}`} {...viewProps} />}
        {run.screen.kind === 'path' && <PathView key={`path-${run.floor}-${run.step}`} {...viewProps} />}
        {run.screen.kind === 'tavern' && <TavernView key={`tavern-${run.floor}-${run.step}`} {...viewProps} />}
        {run.screen.kind === 'shop' && <ShopView key={`shop-${run.floor}-${run.step}`} {...viewProps} />}
        {run.screen.kind === 'event' && <EventView key={`event-${run.floor}-${run.step}`} {...viewProps} />}
      </AnimatePresence>

      {/* ---------- Panel inferior: inspección o mensajes ---------- */}
      <div
        className={`pixel-panel absolute flex flex-col items-center justify-center gap-[5px] overflow-hidden px-[16px] text-center ${combat?.phase === 'round_over' ? 'cursor-pointer' : ''}`}
        style={{ left: 232, top: 410, width: 496, height: 100 }}
        onClick={onSkip}
      >
        {inspected ? (
          <>
            <span className="font-pixel text-[12px] leading-tight" style={{ color: inspected.color }}>
              {inspected.title} {inspected.tag && <span className="text-[7px] text-paper-shade">· {inspected.tag}</span>}
            </span>
            {inspected.lines.map((l) => (
              <span key={l} className="font-term text-[18px] leading-[16px] text-paper">
                {l}
              </span>
            ))}
          </>
        ) : (
          <ScreenMessage run={run} />
        )}
      </div>

      {/* ---------- Números flotantes ---------- */}
      <AnimatePresence>
        {floats.map((f) => (
          <motion.span
            key={f.id}
            className="font-pixel pointer-events-none absolute z-30 whitespace-nowrap text-[18px] drop-shadow-[3px_3px_0_#121417]"
            style={{ left: FLOAT_POS[f.side].x + (f.slot % 3) * 26, top: FLOAT_POS[f.side].y + (f.slot % 3) * 22, color: f.color }}
            initial={{ y: 10, scale: 0.4, opacity: 0 }}
            animate={{ y: -30, scale: 1, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            {f.text}
          </motion.span>
        ))}
      </AnimatePresence>
      </div>

      {/* ---------- Overlays ---------- */}
      <AnimatePresence>
        {combat && (combat.phase === 'victory' || combat.phase === 'defeat') && <EndOverlay key="end" combat={combat} onClaim={onClaim} />}
        {(run.screen.kind === 'gameover' || run.screen.kind === 'runWon') && <RunSummary key="summary" run={run} onRestart={onNewRun} onMenu={onMenu} />}
        {overlay?.kind === 'view' && <DeckOverlay key="deck" title="VER MAZO" sections={deckSections} onClose={() => setOverlay(null)} />}
        {overlay?.kind === 'pick' && (
          <DeckOverlay key="pick" title={overlay.title} sections={[{ label: 'TU MAZO', cards: sortCards(run.player.deck) }]} pick={overlay.pick} onClose={() => setOverlay(null)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

function EnemyPanel({ combat, hitKey }: { combat: CombatState; hitKey: number }) {
  const e = combat.enemy;
  const look = ENEMY_LOOKS[combat.enemyId] ?? ENEMY_LOOKS.crupier;
  return (
    <CharacterPanel
      side="enemy"
      x={RIGHT_X}
      width={RIGHT_W}
      name={e.name}
      hp={e.hp}
      maxHp={e.maxHp}
      shield={e.shield}
      chips={e.chips}
      total={e.hiddenCardId ? '?' : combatantTotal(e)}
      limit={e.bustLimit}
      bust={e.status === 'bust'}
      status={combatStatus(e, combat)}
      portraitSeed={look.seed}
      palette={look.palette}
      hitKey={hitKey}
    />
  );
}

/** HUD derecho fuera de combate: la ruta completa del piso, estilo mapa. */
function FloorTrack({ run }: { run: RunState }) {
  const inspect = useInspectHandlers();
  return (
    <div className="pixel-panel absolute top-[12px] flex h-[128px] flex-col justify-between p-[12px]" style={{ left: RIGHT_X, width: RIGHT_W }}>
      <div className="flex items-center justify-between">
        <span className="font-pixel text-[9px] text-paper">RUTA DEL PISO {run.floor}</span>
        <span className="font-term text-[18px] leading-none text-paper-shade">DUELOS: {run.stats.combatsWon}</span>
      </div>
      <div className="flex items-center justify-between">
        {run.route.map((node, i) => {
          const done = i < run.step;
          const current = i === run.step && run.screen.kind === 'path';
          const fork = node.options.length > 1;
          const signs = node.options.map(pathSign);
          const info = fork
            ? { title: `NODO ${i + 1}: BIFURCACION`, color: COLORS.paper, lines: [signs.map((s) => `${s.title} (${s.sub})`).join('  O  '), 'ELEGIRAS UNO DE LOS DOS.'] }
            : { ...signs[0].info, title: `NODO ${i + 1}: ${signs[0].info.title}` };
          return (
            <div key={i} className="flex items-center">
              <motion.div
                className="flex h-[44px] w-[44px] cursor-help items-center justify-center gap-[2px]"
                style={{
                  background: signs[0].danger ? '#3f1112' : '#1d1c21',
                  boxShadow: `0 0 0 2px ${current ? COLORS.gold : '#2b2e33'}`,
                  opacity: done ? 0.3 : 1,
                }}
                animate={current ? { y: [0, -3, 0] } : { y: 0 }}
                transition={current ? { duration: 1, repeat: Infinity } : undefined}
                {...inspect(info)}
              >
                {fork ? (
                  signs.map((s, j) => <PixelSprite key={j} rows={NODE_ICONS[s.icon]} palette={ICON_PALETTE} pixel={2} />)
                ) : (
                  <PixelSprite rows={NODE_ICONS[signs[0].icon]} palette={ICON_PALETTE} pixel={3} />
                )}
              </motion.div>
              {i < run.route.length - 1 && <div className="mx-[3px] h-[4px] w-[6px]" style={{ background: done ? COLORS.gold : '#2b2e33' }} />}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between">
        {run.route.map((_, i) => (
          <span key={i} className="font-pixel w-[44px] text-center text-[8px]" style={{ color: i === run.step ? COLORS.gold : COLORS.paperShade }}>
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Lecturas de Tarot activas, abajo a la derecha fuera de combate. */
function BlessingStrip({ run }: { run: RunState }) {
  const inspect = useInspectHandlers();
  return (
    <div className="absolute right-[24px] top-[412px] flex flex-col items-end gap-[6px]">
      <span className="font-pixel text-[8px] text-paper-shade">TAROT ACTIVO</span>
      <div className="flex gap-[6px]">
        {run.player.blessings.map((reading) => {
          const b = BLESSINGS[reading.id];
          return (
            <div
              key={reading.id}
              className="tarot-card flex h-[60px] w-[44px] cursor-help items-center justify-center"
              style={{ transform: reading.reversed ? 'rotate(180deg)' : undefined }}
              {...inspect({ title: b.name, tag: `ARCANO ${b.numeral}${reading.reversed ? ' · INVERTIDA' : ''}`, color: COLORS.gold, lines: [readingSide(reading).description] })}
            >
              <span className="font-pixel text-[8px] text-gold">{b.numeral}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ScreenMessage({ run }: { run: RunState }) {
  let title = '';
  let detail = '';
  let color: string = COLORS.paper;
  let extra: ReactNode = null;
  const s = run.screen;

  if (s.kind === 'combat') {
    const c = s.combat;
    const r = c.lastResult;
    switch (c.phase) {
      case 'round_start':
        title = c.round === 0 ? `¡${c.enemy.name} TE DESAFIA!` : 'BARAJANDO...';
        break;
      case 'player_turn': {
        title = 'TU TURNO';
        const flags = [c.flags.doubleDown && 'DOUBLE DOWN ACTIVO', c.flags.insurance && 'SEGURO ACTIVO'].filter(Boolean);
        detail = flags.length ? flags.join(' · ') : 'PEDÍ CARTA O PLANTATE · TOCA UNA CARTA O FICHA PARA VER SU EFECTO';
        if (flags.length) color = COLORS.gold;
        break;
      }
      case 'enemy_turn':
        title = c.player.status === 'bust' ? (c.flags.insurance ? '¡TE PASASTE! EL SEGURO TE DEJA EN 15' : '¡TE PASASTE!') : 'TURNO DEL RIVAL';
        color = c.player.status === 'bust' ? COLORS.blood : COLORS.paper;
        detail = 'EL RIVAL ESTÁ PENSANDO...';
        break;
      default:
        if (r) {
          if (r.winner === 'player') {
            title = `¡GANAS LA MANO! ${r.damage} DE DAÑO`;
            color = COLORS.gold;
          } else if (r.winner === 'enemy') {
            title = `PIERDES LA MANO: ${r.damage} DE DAÑO`;
            color = COLORS.blood;
          } else title = 'EMPATE: SIN DAÑO';
          const parts = [`${r.playerScore} CONTRA ${r.enemyScore}`];
          if (r.tieBreak) parts.push('DESEMPATE POR REGLA');
          if (r.bonus && !r.tieBreak) parts.push(`+${r.bonus} BONUS`);
          if (r.doubled) parts.push('x2 DOUBLE DOWN');
          if (r.absorbed) parts.push(`${r.absorbed} BLOQUEADO`);
          detail = parts.join(' · ');
        }
        if (c.phase === 'round_over') {
          extra = (
            <div className="flex w-[300px] flex-col items-center gap-[4px]">
              <div className="pixel-inset h-[8px] w-full bg-ink p-[2px]">
                <motion.div
                  key={`bar-${c.round}`}
                  className="h-full bg-gold"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: ROUND_PAUSE_MS / 1000, ease: 'linear' }}
                />
              </div>
              <span className="font-pixel text-[7px] text-paper-shade">ESPACIO O CLIC PARA SEGUIR</span>
            </div>
          );
        }
    }
  } else if (s.kind === 'reward') {
    title = 'BOTIN DEL RIVAL';
    detail = 'TOCA O PASA EL MOUSE SOBRE UNA CARTA PARA LEER SU EFECTO';
  } else if (s.kind === 'tarot') {
    title = 'LA BARAJA DEL DESTINO';
    detail = 'LA LECTURA ES OBLIGATORIA Y SU EFECTO ES PERMANENTE';
  } else if (s.kind === 'path') {
    title = s.options.length > 1 ? 'EL PASILLO SE BIFURCA' : 'EL CAMINO SIGUE';
    detail = 'PASA EL MOUSE SOBRE LA RUTA (ARRIBA A LA DERECHA) PARA PLANIFICAR';
  } else if (s.kind === 'tavern') {
    title = 'EL TABERNERO TE SIRVE UNA JARRA';
    detail = 'CURATE O TRABAJA UNA CARTA DE TU MAZO';
  } else if (s.kind === 'shop') {
    title = `TUS MONEDAS: ${run.player.chips}`;
    color = COLORS.gold;
    detail = 'ELIGE Y COMPRA, O PAGA PARA ELIMINAR UNA CARTA DE TU MAZO';
  } else if (s.kind === 'event') {
    title = 'ALGO SE MUEVE EN LA PENUMBRA';
    detail = 'ACEPTA EL TRATO O SIGUE TU CAMINO';
  }

  return (
    <motion.div
      key={`${s.kind}-${title}`}
      className="flex flex-col items-center gap-[5px]"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      <span className="font-pixel text-[12px]" style={{ color }}>
        {title}
      </span>
      {detail && <span className="font-term text-[18px] leading-[16px] text-paper-shade">{detail}</span>}
      {extra}
    </motion.div>
  );
}

function EndOverlay({ combat, onClaim }: { combat: CombatState; onClaim: () => void }) {
  const won = combat.phase === 'victory';
  return (
    <motion.div
      className="absolute inset-0 z-50 flex items-center justify-center bg-void/75"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: 0.6 } }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="pixel-panel flex w-[480px] flex-col items-center gap-[20px] p-[32px]"
        initial={{ scale: 0.6, y: 30 }}
        animate={{ scale: 1, y: 0, transition: { delay: 0.6, type: 'spring', stiffness: 300, damping: 16 } }}
      >
        <span className="font-pixel text-[28px]" style={{ color: won ? COLORS.gold : COLORS.blood }}>
          {won ? '¡VICTORIA!' : 'DERROTA'}
        </span>
        <span className="font-term text-center text-[22px] leading-tight text-paper">
          {won ? `${combat.enemy.name} CAE EN LA RONDA ${combat.round}. SUS MONEDAS SON TUYAS.` : 'LA CASA SIEMPRE COBRA.'}
        </span>
        <motion.button type="button" onClick={onClaim} className="pixel-btn-small font-pixel text-[12px]" whileHover={{ y: -2 }} whileTap={{ y: 2 }}>
          {won ? 'COBRAR BOTIN ▶' : 'CONTINUAR ▶'}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

/** Resumen final: victoria de la run o derrota, con estadísticas y mazo final. */
function RunSummary({ run, onRestart, onMenu }: { run: RunState; onRestart: () => void; onMenu: () => void }) {
  const won = run.screen.kind === 'runWon';
  const stats: [string, string | number][] = [
    ['PISO ALCANZADO', `${run.floor} / 3`],
    ['DUELOS GANADOS', run.stats.combatsWon],
    ['CARTAS JUGADAS', run.stats.cardsPlayed],
    ['MAYOR DAÑO', run.stats.maxDamage],
    ['MONEDAS', run.player.chips],
    ['BLACKJACKS', run.stats.blackjacks],
  ];
  return (
    <motion.div className="absolute inset-0 z-50 flex items-center justify-center bg-void/90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className="pixel-panel flex w-[860px] flex-col items-center gap-[14px] p-[24px]"
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      >
        <span className="font-pixel text-[24px]" style={{ color: won ? COLORS.gold : COLORS.blood }}>
          {won ? '¡LA BOVEDA ES TUYA!' : 'FIN DE LA PARTIDA'}
        </span>
        <span className="font-term text-[22px] leading-none text-paper-shade">
          {won ? 'DERROTASTE AL GRAN BANQUERO. LA CASA, POR UNA VEZ, PIERDE.' : 'LA CASA SIEMPRE COBRA. INTÉNTALO DE NUEVO.'}
        </span>
        <div className="grid w-full grid-cols-3 gap-[8px]">
          {stats.map(([k, v]) => (
            <div key={k} className="pixel-badge flex flex-col gap-[4px] px-[10px] py-[6px]">
              <span className="font-pixel text-[7px] text-paper-shade">{k}</span>
              <span className="font-term truncate text-[22px] leading-none text-paper">{v}</span>
            </div>
          ))}
        </div>
        <div className="flex w-full flex-col gap-[6px]">
          <span className="font-pixel text-[8px] text-paper-shade">MAZO FINAL ({run.player.deck.length})</span>
          <div className="flex max-h-[150px] flex-wrap gap-[4px] overflow-y-auto">
            {sortCards(run.player.deck).map((c) => (
              <ScaledCard key={c.id} card={c} scale={0.42} />
            ))}
          </div>
        </div>
        <div className="flex gap-[14px]">
          <motion.button
            type="button"
            onClick={() => {
              sfx.button();
              onRestart();
            }}
            className="pixel-btn-small font-pixel text-[12px]"
            whileHover={{ y: -2 }}
            whileTap={{ y: 2 }}
          >
            NUEVA PARTIDA ▶
          </motion.button>
          <motion.button
            type="button"
            onClick={() => {
              sfx.button();
              onMenu();
            }}
            className="pixel-btn-small pixel-btn-dark font-pixel text-[12px]"
            whileHover={{ y: -2 }}
            whileTap={{ y: 2 }}
          >
            MENU
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
