import { AnimatePresence, motion } from 'framer-motion';
import type { Card, CombatState, Side } from '../engine';
import { ArcadeButton } from './ArcadeButton';
import { HIDDEN_CARD_INFO, useInspectHandlers } from './inspect';
import { CARD_H, CARD_W, DECK_POS, DISCARD_POS, HAND_ZONES, handSlot } from './layout';
import { DeckPile, DiscardPile } from './Piles';
import { CardFace, FlipCard, usePlayerBack } from './PlayingCard';
import { COLORS } from './sprites';

/** Retardo de reparto para las cartas robadas en la última acción. */
export function dealDelays(state: CombatState): Map<string, number> {
  const base = state.events.some((e) => e.type === 'round_start') ? 0.35 : 0;
  const map = new Map<string, number>();
  let i = 0;
  for (const e of state.events) if (e.type === 'draw') map.set(e.card.id, base + i++ * 0.22);
  return map;
}

interface Props {
  combat: CombatState;
  onHit: () => void;
  onStand: () => void;
  onOpenDeck: () => void;
}

export function CombatView({ combat, onHit, onStand, onOpenDeck }: Props) {
  const inspect = useInspectHandlers();
  const delays = dealDelays(combat);
  const canAct = combat.phase === 'player_turn';
  const peekCard = combat.flags.peek ? combat.player.drawPile[0] : undefined;
  const playerBack = usePlayerBack();
  return (
    <>
      {(['player', 'enemy'] as const).map((side) => {
        const zone = HAND_ZONES[side];
        const active = (side === 'player' && combat.phase === 'player_turn') || (side === 'enemy' && combat.phase === 'enemy_turn');
        return (
          <div
            key={side}
            className={`hand-zone absolute ${active ? 'hand-zone--active' : ''}`}
            style={{ left: zone.x - 8, top: zone.y - 14, width: zone.w + 16, height: CARD_H + 44 }}
          />
        );
      })}

      <DeckPile pos={DECK_POS.player} count={combat.player.drawPile.length} label="MAZO" onClick={onOpenDeck} back={playerBack} />
      <DiscardPile pos={DISCARD_POS.player} cards={combat.player.discardPile} label="DESC." />
      <DiscardPile pos={DISCARD_POS.enemy} cards={combat.enemy.discardPile} label="DESC." />
      <DeckPile pos={DECK_POS.enemy} count={combat.enemy.drawPile.length} label="MAZO" />

      {/* Vistazo: la próxima carta, boca arriba sobre el mazo */}
      <AnimatePresence>
        {peekCard && (
          <motion.div
            key={`peek-${peekCard.id}`}
            className="absolute z-20 cursor-help"
            style={{ left: DECK_POS.player.x, top: DECK_POS.player.y, width: CARD_W, height: CARD_H }}
            initial={{ y: 0, rotate: 0, opacity: 0 }}
            animate={{ y: -34, rotate: 6, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            {...inspect(peekCard)}
          >
            <span className="font-pixel absolute -top-[16px] left-1/2 -translate-x-1/2 whitespace-nowrap bg-gold px-[4px] py-[2px] text-[7px] text-ink">
              PROXIMA
            </span>
            <div className="select-ring pointer-events-none absolute -inset-[3px]" />
            <CardFace card={peekCard} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 z-10">
        <AnimatePresence>
          {(['player', 'enemy'] as const).flatMap((side) =>
            combat[side].hand.map((card, i, hand) => (
              <HandCard
                key={card.id}
                card={card}
                side={side}
                index={i}
                count={hand.length}
                delay={delays.get(card.id) ?? 0}
                hidden={combat[side].hiddenCardId === card.id}
              />
            )),
          )}
        </AnimatePresence>
      </div>

      <ArcadeButton
        label="HIT"
        sub="PEDIR"
        hotkey="H"
        color={COLORS.hit}
        dark="#1a3639"
        disabled={!canAct}
        onPress={onHit}
        style={{ left: 416, top: 166, width: 128, height: 88 }}
      />
      <ArcadeButton
        label="STAND"
        sub="PLANTARSE"
        hotkey="S"
        color={COLORS.stand}
        dark="#5e191a"
        disabled={!canAct}
        onPress={onStand}
        style={{ left: 416, top: 282, width: 128, height: 88 }}
      />
    </>
  );
}

function HandCard({
  card,
  side,
  index,
  count,
  delay,
  hidden,
}: {
  card: Card;
  side: Side;
  index: number;
  count: number;
  delay: number;
  hidden: boolean;
}) {
  const inspect = useInspectHandlers();
  const playerBack = usePlayerBack();
  const slot = handSlot(side, index, count);
  const deck = DECK_POS[side];
  const discard = DISCARD_POS[card.owner ?? side];
  return (
    <motion.div
      className="pointer-events-auto absolute left-0 top-0 cursor-help"
      style={{ width: CARD_W, height: CARD_H, zIndex: 10 + index, transformPerspective: 700 }}
      initial={{ x: deck.x, y: deck.y, rotate: 0, rotateY: 180, scale: 1 }}
      animate={{
        x: slot.x,
        y: slot.y,
        rotate: slot.rotate,
        rotateY: hidden ? 180 : 0,
        scale: 1,
        transition: {
          x: { type: 'spring', stiffness: 260, damping: 24, delay },
          y: { type: 'spring', stiffness: 260, damping: 24, delay },
          rotate: { duration: 0.3, delay },
          rotateY: { duration: 0.3, delay: delay + 0.2, ease: 'easeOut' },
        },
      }}
      whileHover={{ y: slot.y - 10, transition: { duration: 0.12 } }}
      exit={{
        x: discard.x,
        y: discard.y,
        rotate: -4,
        scale: 0.96,
        transition: { duration: 0.32, ease: 'easeIn', delay: index * 0.04 },
      }}
      {...inspect(hidden ? HIDDEN_CARD_INFO : card)}
    >
      <FlipCard card={card} back={(card.owner ?? side) === 'player' ? playerBack : 'clasico'} />
    </motion.div>
  );
}
