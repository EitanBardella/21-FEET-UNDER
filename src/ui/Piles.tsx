import type { Card } from '../engine';
import { useInspectHandlers } from './inspect';
import { CARD_H, CARD_W, type Point } from './layout';
import type { CardBackId } from './cardBacks';
import { CardBack, CardFace } from './PlayingCard';

export function DeckPile({ pos, count, label, onClick, back }: { pos: Point; count: number; label: string; onClick?: () => void; back?: CardBackId }) {
  const layers = Math.min(4, Math.ceil(count / 5));
  return (
    <div
      className={`absolute ${onClick ? 'cursor-pointer transition-transform hover:-translate-y-[3px]' : ''}`}
      style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H }}
      onClick={onClick}
      title={onClick ? 'VER MAZO' : undefined}
    >
      <div className="pile-slot absolute inset-0" />
      {Array.from({ length: layers }, (_, i) => (
        <div key={i} className="absolute" style={{ left: -i * 2, top: -i * 3, width: CARD_W, height: CARD_H }}>
          <CardBack design={back} />
        </div>
      ))}
      <PileLabel text={`${label} ${count}`} />
    </div>
  );
}

export function DiscardPile({ pos, cards, label }: { pos: Point; cards: Card[]; label: string }) {
  const inspect = useInspectHandlers();
  const top = cards[cards.length - 1];
  return (
    <div className="absolute" style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H }}>
      <div className="pile-slot absolute inset-0" />
      {top && (
        <div className="absolute inset-0 cursor-help opacity-80" style={{ transform: 'rotate(-4deg)' }} {...inspect(top)}>
          <CardFace card={top} />
        </div>
      )}
      <PileLabel text={`${label} ${cards.length}`} />
    </div>
  );
}

function PileLabel({ text }: { text: string }) {
  return (
    <span className="font-pixel pointer-events-none absolute left-1/2 top-[calc(100%+10px)] -translate-x-1/2 whitespace-nowrap text-[8px] text-paper-shade">
      {text}
    </span>
  );
}
