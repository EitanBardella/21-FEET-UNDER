import { motion } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import {
  ABILITIES,
  BLESSINGS,
  readingSide,
  EVENTS,
  REMOVE_PRICE,
  TAVERN_HEAL,
  canRemoveCard,
  canUpgrade,
  chooseReward,
  choosePath,
  chooseTarot,
  eventAccept,
  eventBlocker,
  getEnemy,
  leaveEvent,
  leaveShop,
  shopBuy,
  shopBuyAbility,
  shopRemove,
  tavernDuplicate,
  tavernRest,
  tavernUpgrade,
  type Card,
  type PathOption,
  type RunState,
} from '../engine';
import { sfx } from '../audio/sfx';
import { ChipSprite, abilityInfo } from './AbilityChips';
import { TarotCard } from './TarotArt';
import type { PickMode } from './DeckOverlay';
import { useInspectHandlers, type InfoItem } from './inspect';
import { PixelSprite } from './PixelSprite';
import { ScaledCard } from './PlayingCard';
import { COIN_SPRITE, COLORS, ICON_PALETTE, NODE_ICONS } from './sprites';

type Act = (fn: (r: RunState) => RunState) => void;
type OpenPicker = (title: string, pick: PickMode) => void;

interface ViewProps {
  run: RunState;
  act: Act;
  openPicker: OpenPicker;
}

const enter = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16, pointerEvents: 'none' as const },
  transition: { duration: 0.25 },
};

function Title({ text, sub }: { text: string; sub?: string }) {
  return (
    <div className="absolute left-0 right-0 top-[150px] flex flex-col items-center gap-[6px]">
      <span className="font-pixel text-[16px] text-gold drop-shadow-[2px_2px_0_#121417]">{text}</span>
      {sub && <span className="font-term text-[20px] leading-none text-paper-shade">{sub}</span>}
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = 'gold' }: { children: ReactNode; onClick: () => void; disabled?: boolean; variant?: 'gold' | 'dark' | 'red' }) {
  const cls = variant === 'dark' ? 'pixel-btn-dark' : variant === 'red' ? 'pixel-btn-red' : '';
  return (
    <button type="button" className={`pixel-btn-small ${cls} font-pixel text-[10px] disabled:opacity-40`} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

/** Carta elegible (recompensa y tienda). */
function CardChoice({ card, selected, disabled, onSelect, footer }: { card: Card; selected: boolean; disabled?: boolean; onSelect: () => void; footer?: ReactNode }) {
  const inspect = useInspectHandlers();
  return (
    <div className="flex flex-col items-center gap-[10px]">
      <motion.div
        className={`relative ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        initial={{ rotateY: 180, y: 30, opacity: 0 }}
        animate={{ rotateY: 0, y: selected ? -12 : 0, opacity: disabled ? 0.35 : 1 }}
        whileHover={disabled ? undefined : { y: selected ? -12 : -6 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        {...inspect(card)}
        onClick={() => {
          if (disabled) return;
          sfx.select();
          onSelect();
        }}
      >
        <ScaledCard card={card} scale={1.2} />
        {selected && <div className="select-ring pointer-events-none absolute -inset-[6px]" />}
      </motion.div>
      {footer}
    </div>
  );
}

function Price({ value, afford }: { value: number; afford: boolean }) {
  return (
    <div className="pixel-badge flex items-center gap-[6px] px-[10px] py-[4px]">
      <PixelSprite rows={COIN_SPRITE} palette={{ '#': COLORS.ink, h: COLORS.gold }} pixel={2} />
      <span className="font-term text-[22px] leading-none" style={{ color: afford ? COLORS.gold : COLORS.blood }}>
        {value}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Carteles
// ---------------------------------------------------------------------------

type IconKey = keyof typeof NODE_ICONS;

function Signpost({
  icon,
  title,
  sub,
  danger,
  disabled,
  delay = 0,
  info,
  onChoose,
}: {
  icon: IconKey;
  title: string;
  sub: string;
  danger?: boolean;
  disabled?: boolean;
  delay?: number;
  info?: InfoItem;
  onChoose: () => void;
}) {
  const inspect = useInspectHandlers();
  return (
    <motion.button
      type="button"
      disabled={disabled}
      className="group relative flex w-[200px] flex-col items-center disabled:cursor-not-allowed"
      initial={{ y: -40, opacity: 0, rotate: -4 }}
      animate={{ y: 0, opacity: disabled ? 0.4 : 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 14, delay }}
      whileHover={disabled ? undefined : { y: -6, rotate: [0, -2, 2, 0] }}
      whileTap={disabled ? undefined : { y: 2 }}
      {...(info ? inspect(info) : {})}
      onClick={() => {
        sfx.button();
        onChoose();
      }}
    >
      <div className={`sign-board flex h-[112px] w-[200px] flex-col items-center justify-center gap-[6px] px-[8px] ${danger ? 'sign-board--danger' : ''}`}>
        <PixelSprite rows={NODE_ICONS[icon]} palette={ICON_PALETTE} pixel={4} />
        <span className="font-pixel text-[13px] leading-none text-paper drop-shadow-[2px_2px_0_#121417]">{title}</span>
        <span className="font-term text-[18px] leading-none text-paper/80">{sub}</span>
      </div>
      <div className="sign-post h-[56px] w-[16px]" />
    </motion.button>
  );
}

export function pathSign(o: PathOption): { icon: IconKey; title: string; sub: string; danger?: boolean; info: InfoItem } {
  switch (o.kind) {
    case 'duel': {
      const e = getEnemy(o.enemyId!);
      return {
        icon: 'duel',
        title: 'DUELO',
        sub: e.name,
        info: { title: `DUELO: ${e.name}`, tag: e.epithet, color: COLORS.paper, lines: ['PELEA Y ELIGE 1 DE 3 CARTAS COMO BOTÍN.'] },
      };
    }
    case 'boss': {
      const e = getEnemy(o.enemyId!);
      return { icon: 'boss', title: 'JEFE', sub: e.name, danger: true, info: { title: e.name, tag: e.epithet, color: COLORS.blood, lines: [`REGLA: ${e.rule}.`, 'AL VENCERLO: LECTURA DE TAROT Y UNA FICHA ACTIVA.'] } };
    }
    case 'tavern':
      return { icon: 'tavern', title: 'TABERNA', sub: 'DESCANSO', info: { title: 'TABERNA', color: COLORS.gold, lines: [`CURA ${TAVERN_HEAL} PV, O MEJORA / DUPLICA UNA CARTA.`] } };
    case 'shop':
      return { icon: 'shop', title: 'TIENDA', sub: 'CLANDESTINA', info: { title: 'TIENDA CLANDESTINA', color: COLORS.gold, lines: ['COMPRA CARTAS O FICHAS ACTIVAS, O PAGA PARA QUEMAR UNA CARTA.'] } };
    case 'event':
      return { icon: 'event', title: 'EVENTO', sub: '¿¿??', info: { title: 'EVENTO MISTERIOSO', color: COLORS.paper, lines: ['RIESGO Y RECOMPENSA. NADIE SABE QUÉ HAY DETRÁS.'] } };
  }
}

// ---------------------------------------------------------------------------
// Recompensa de combate
// ---------------------------------------------------------------------------

export function RewardView({ run, act }: ViewProps) {
  const [sel, setSel] = useState<string | null>(null);
  if (run.screen.kind !== 'reward') return null;
  const s = run.screen;
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text="RECOMPENSA DE COMBATE" sub={`+${s.chipsGained} MONEDAS COBRADAS · ELIGE 1 CARTA PARA TU MAZO O SALTA`} />
      <div className="absolute left-0 right-0 top-[206px] flex items-start justify-center gap-[40px]">
        {s.options.map((c) => (
          <CardChoice key={c.id} card={c} selected={sel === c.id} onSelect={() => setSel(c.id)} />
        ))}
      </div>
      <div className="absolute left-0 right-0 top-[364px] flex justify-center gap-[16px]">
        <Btn
          disabled={!sel}
          onClick={() => {
            sfx.buy();
            act((r) => chooseReward(r, sel));
          }}
        >
          TOMAR CARTA ▶
        </Btn>
        <Btn
          variant="dark"
          onClick={() => {
            sfx.button();
            act((r) => chooseReward(r, null));
          }}
        >
          SALTAR
        </Btn>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Lectura de Tarot (tras un jefe)
// ---------------------------------------------------------------------------

export function TarotView({ run, act }: ViewProps) {
  const [sel, setSel] = useState<number | null>(null);
  const inspect = useInspectHandlers();
  if (run.screen.kind !== 'tarot') return null;
  const s = run.screen;
  const extras = [`+${s.chipsGained} MONEDAS`];
  if (s.abilityGained) extras.push(`NUEVA FICHA: ${ABILITIES[s.abilityGained].name}`);
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text="LECTURA DEL TAROT" sub={`${extras.join(' · ')} · ELIGE 1 (OBLIGATORIO)`} />
      <div className="absolute left-0 right-0 top-[196px] flex items-start justify-center gap-[70px]">
        {s.options.map((reading, i) => {
          const b = BLESSINGS[reading.id];
          return (
            <motion.button
              key={reading.id}
              type="button"
              className="flex items-start gap-[12px] text-left"
              initial={{ rotateY: 180, opacity: 0, y: -20 }}
              animate={{ rotateY: 0, opacity: 1, y: sel === i ? -10 : 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 18, delay: i * 0.2 }}
              whileHover={{ y: sel === i ? -10 : -5 }}
              {...inspect({
                title: b.name,
                tag: `ARCANO ${b.numeral} · ${reading.reversed ? 'INVERTIDA' : 'AL DERECHO'}`,
                color: reading.reversed ? COLORS.blood : COLORS.gold,
                lines: [readingSide(reading).description, 'EFECTO PERMANENTE PARA EL RESTO DE LA PARTIDA.'],
              })}
              onClick={() => {
                sfx.select();
                setSel(i);
              }}
            >
              <TarotCard reading={reading} pixel={2.5} selected={sel === i} />
            </motion.button>
          );
        })}
      </div>
      <div className="absolute right-[36px] top-[340px]">
        <Btn
          disabled={sel === null}
          onClick={() => {
            if (sel === null) return;
            sfx.magic();
            act((r) => chooseTarot(r, sel));
          }}
        >
          ACEPTAR DESTINO ▶
        </Btn>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Camino
// ---------------------------------------------------------------------------

export function PathView({ run, act }: ViewProps) {
  if (run.screen.kind !== 'path') return null;
  const opts = run.screen.options;
  const boss = opts[0]?.kind === 'boss';
  const fork = opts.length > 1;
  const sub = boss ? 'EL JEFE DEL PISO TE ESPERA' : fork ? 'BIFURCACION: SOLO PUEDES TOMAR UN CAMINO' : 'ENCUENTRO FIJO';
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text={fork ? 'ELIGE TU CAMINO' : 'SIGUIENTE PARADA'} sub={`PISO ${run.floor} · NODO ${run.step + 1} DE 5 · ${sub}`} />
      <div className="absolute left-0 right-0 top-[214px] flex items-start justify-center gap-[64px]">
        {opts.map((o, i) => {
          const sign = pathSign(o);
          return <Signpost key={`${o.kind}-${i}`} {...sign} delay={i * 0.08} onChoose={() => act((r) => choosePath(r, i))} />;
        })}
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Taberna
// ---------------------------------------------------------------------------

export function TavernView({ run, act, openPicker }: ViewProps) {
  if (run.screen.kind !== 'tavern') return null;
  const full = run.player.hp >= run.player.maxHp;
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text="TABERNA · DESCANSO" sub="ELIGE UNA SOLA OPCION" />
      <div className="absolute left-0 right-0 top-[214px] flex items-start justify-center gap-[48px]">
        <Signpost
          icon="rest"
          title={`+${TAVERN_HEAL} PV`}
          sub={full ? 'YA ESTAS SANO' : 'RECUPERAR VIDA'}
          disabled={full}
          onChoose={() => {
            sfx.heal();
            act(tavernRest);
          }}
        />
        <Signpost
          icon="upgrade"
          title="MEJORAR"
          sub="+1 NIVEL A UNA CARTA"
          delay={0.08}
          onChoose={() =>
            openPicker('MEJORAR UNA CARTA', {
              confirmLabel: 'MEJORAR ▲',
              allowed: canUpgrade,
              onConfirm: (c) => {
                sfx.magic();
                act((r) => tavernUpgrade(r, c.id));
              },
            })
          }
        />
        <Signpost
          icon="duplicate"
          title="DUPLICAR"
          sub="COPIA UNA CARTA"
          delay={0.16}
          onChoose={() =>
            openPicker('DUPLICAR UNA CARTA', {
              confirmLabel: 'DUPLICAR',
              onConfirm: (c) => {
                sfx.magic();
                act((r) => tavernDuplicate(r, c.id));
              },
            })
          }
        />
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Tienda clandestina
// ---------------------------------------------------------------------------

const ABILITY_SEL = '__ability';

export function ShopView({ run, act, openPicker }: ViewProps) {
  const [sel, setSel] = useState<string | null>(null);
  const inspect = useInspectHandlers();
  if (run.screen.kind !== 'shop') return null;
  const s = run.screen;
  const chips = run.player.chips;
  const selOffer = s.offers.find((o) => o.card.id === sel);
  const ab = s.abilityOffer;
  const price = sel === ABILITY_SEL ? ab?.price : selOffer?.price;
  const canBuy = sel === ABILITY_SEL ? !!ab && chips >= ab.price : !!selOffer && !s.bought && chips >= selOffer.price;
  const canRemove = canRemoveCard(run);
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text="TIENDA CLANDESTINA" sub={s.bought ? 'YA COMPRASTE TU CARTA · LA FICHA SE VENDE APARTE' : 'COMPRA 1 CARTA Y/O LA FICHA · O PAGA POR QUEMAR UNA CARTA'} />
      <div className="absolute left-0 right-0 top-[200px] flex items-start justify-center gap-[34px]">
        {s.offers.map((o) => (
          <CardChoice
            key={o.card.id}
            card={o.card}
            selected={sel === o.card.id}
            disabled={s.bought}
            onSelect={() => setSel(o.card.id)}
            footer={<Price value={o.price} afford={chips >= o.price} />}
          />
        ))}
        {ab && (
          <div className="flex flex-col items-center gap-[10px]">
            <motion.button
              type="button"
              className="relative flex h-[125px] w-[96px] flex-col items-center justify-center gap-[8px]"
              animate={{ y: sel === ABILITY_SEL ? -12 : 0 }}
              whileHover={{ y: sel === ABILITY_SEL ? -12 : -6 }}
              {...inspect(abilityInfo(ab.id))}
              onClick={() => {
                sfx.select();
                setSel(ABILITY_SEL);
              }}
            >
              <ChipSprite id={ab.id} pixel={6} />
              <span className="font-pixel text-center text-[7px] leading-tight text-paper">{ABILITIES[ab.id].name}</span>
              {sel === ABILITY_SEL && <div className="select-ring pointer-events-none absolute -inset-[6px]" />}
            </motion.button>
            <Price value={ab.price} afford={chips >= ab.price} />
          </div>
        )}
      </div>
      <div className="absolute left-0 right-0 top-[380px] flex justify-center gap-[14px]">
        <Btn
          disabled={!canBuy}
          onClick={() => {
            sfx.buy();
            if (sel === ABILITY_SEL) act(shopBuyAbility);
            else if (selOffer) act((r) => shopBuy(r, selOffer.card.id));
            setSel(null);
          }}
        >
          COMPRAR{price !== undefined ? ` (${price})` : ''}
        </Btn>
        <Btn
          variant="red"
          disabled={!canRemove}
          onClick={() =>
            openPicker(`ELIMINAR UNA CARTA (${REMOVE_PRICE} MONEDAS)`, {
              confirmLabel: 'ELIMINAR',
              onConfirm: (c) => {
                sfx.burn();
                act((r) => shopRemove(r, c.id));
              },
            })
          }
        >
          {s.removed ? 'YA ELIMINASTE' : `ELIMINAR CARTA (${REMOVE_PRICE})`}
        </Btn>
        <Btn
          variant="dark"
          onClick={() => {
            sfx.button();
            act(leaveShop);
          }}
        >
          SALIR ▶
        </Btn>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Evento misterioso
// ---------------------------------------------------------------------------

const EVENT_ICON: Record<string, IconKey> = { apuesta: 'shop', pacto: 'boss', duplicador: 'duplicate', mesa: 'upgrade' };

export function EventView({ run, act, openPicker }: ViewProps) {
  if (run.screen.kind !== 'event') return null;
  const s = run.screen;
  const ev = EVENTS[s.eventId];
  const blocker = eventBlocker(run);
  const accept = () => {
    if (s.eventId === 'duplicador') {
      openPicker('EL DUPLICADOR: ELIGE UNA CARTA', {
        confirmLabel: 'CLONAR',
        onConfirm: (c) => {
          sfx.magic();
          act((r) => eventAccept(r, c.id));
        },
      });
      return;
    }
    if (s.eventId === 'pacto') sfx.damage();
    else sfx.magic();
    act((r) => eventAccept(r));
  };
  return (
    <motion.div className="absolute inset-0" {...enter}>
      <Title text={ev.title} sub="EVENTO MISTERIOSO" />
      <div className="absolute left-[150px] top-[204px] flex w-[660px] items-center gap-[28px]">
        <motion.div className="sign-board flex h-[120px] w-[120px] shrink-0 items-center justify-center" animate={{ rotate: [0, -2, 2, 0] }} transition={{ duration: 3, repeat: Infinity }}>
          <PixelSprite rows={NODE_ICONS[EVENT_ICON[s.eventId] ?? 'event']} palette={ICON_PALETTE} pixel={8} />
        </motion.div>
        <div className="flex flex-col gap-[14px]">
          <p className="font-term text-[24px] leading-[22px] text-paper">{s.result ?? ev.text}</p>
          <div className="flex gap-[14px]">
            {s.result ? (
              <Btn
                onClick={() => {
                  sfx.button();
                  act(leaveEvent);
                }}
              >
                CONTINUAR ▶
              </Btn>
            ) : (
              <>
                <Btn variant={s.eventId === 'pacto' ? 'red' : 'gold'} disabled={!!blocker} onClick={accept}>
                  {ev.accept}
                </Btn>
                <Btn
                  variant="dark"
                  onClick={() => {
                    sfx.button();
                    act(leaveEvent);
                  }}
                >
                  IRSE
                </Btn>
              </>
            )}
          </div>
          {blocker && !s.result && <span className="font-term text-[20px] text-blood">{blocker}</span>}
        </div>
      </div>
    </motion.div>
  );
}
