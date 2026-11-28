import { motion } from 'framer-motion';
import { useState } from 'react';
import { ALBUM, BLESSINGS, mostPlayed, readingSide, type AlbumEntry } from '../engine';
import { useApp } from '../game/AppState';
import { sfx } from '../audio/sfx';
import { cardInfo, type InfoItem } from './inspect';
import { CardBack, ScaledCard } from './PlayingCard';
import { BackButton, SettingsButton } from './Settings';
import { COLORS } from './sprites';
import { TarotIllustration } from './TarotArt';

const PER_PAGE = 12;

function entryInfo(e: AlbumEntry): InfoItem {
  if (e.kind === 'card') return cardInfo(e.card);
  const b = BLESSINGS[e.id];
  return {
    title: b.name,
    tag: `ARCANO ${b.numeral}`,
    color: COLORS.gold,
    lines: [`AL DERECHO: ${readingSide({ id: e.id, reversed: false }).description}`, `INVERTIDA: ${readingSide({ id: e.id, reversed: true }).description}`],
  };
}

export function AlbumScreen({ onBack }: { onBack: () => void }) {
  const { meta, profile, openSettings } = useApp();
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState<InfoItem | null>(null);
  const known = new Set(meta.discovered);
  const pages = Math.ceil(ALBUM.length / PER_PAGE);
  const entries = ALBUM.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const top = mostPlayed(meta);
  const collected = ALBUM.filter((e) => known.has(e.key)).length;

  const stats: [string, string | number][] = [
    ['CARTAS COLECCIONADAS', `${collected}/${ALBUM.length}`],
    ['TOTAL DE SESIONES', meta.sessions],
    ['TOTAL DE VICTORIAS', meta.victories],
    ['RACHA MÁS LARGA', meta.bestStreak],
    ['TOTAL DE BLACKJACKS', meta.blackjacks],
    ['CARTA MÁS JUGADA', top ? `${top.name} (${top.count})` : '-'],
    ['DUELOS GANADOS', meta.duelsWon],
    ['JEFES DERROTADOS', meta.bossesDefeated],
    ['PISO MÁS PROFUNDO', meta.bestFloor || '-'],
  ];

  const turn = (dir: number) => {
    sfx.flip();
    setPage((p) => (p + dir + pages) % pages);
  };

  return (
    <div className="felt absolute inset-0">
      <SettingsButton floating onClick={() => openSettings(true)} />
      <BackButton label="MENU" onClick={onBack} />

      <div className="stage-center">
      <motion.div className="absolute left-[40px] top-[52px] flex h-[470px] w-[880px]" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        {/* Página izquierda: estadísticas */}
        <div className="notebook-page notebook-yellow flex w-[330px] flex-col gap-[6px] px-[22px] py-[18px]">
          <span className="font-pixel text-[13px] text-stand">MIS NUMEROS</span>
          <span className="font-term mb-[6px] text-[18px] leading-none text-[#5d5850]">ANOTADO A MANO, CON LÁPIZ MORDIDO</span>
          {stats.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-[8px] border-b-2 border-dashed border-[#a8935a] pb-[3px]">
              <span className="font-pixel text-[7px] text-ink">{k}</span>
              <span className="font-term truncate text-right text-[21px] leading-none text-stand">{v}</span>
            </div>
          ))}
          <div className="mt-auto min-h-[66px]">
            {hover ? (
              <div className="flex flex-col gap-[2px]">
                <span className="font-pixel text-[9px]" style={{ color: COLORS.stand }}>
                  {hover.title} <span className="text-[6px] text-[#5d5850]">· {hover.tag}</span>
                </span>
                {hover.lines.map((l) => (
                  <span key={l} className="font-term text-[16px] leading-[15px] text-ink">
                    {l}
                  </span>
                ))}
              </div>
            ) : (
              <span className="font-term text-[17px] leading-[16px] text-[#5d5850]">PASA EL MOUSE O TOCA UNA CARTA DESCUBIERTA PARA LEERLA.</span>
            )}
          </div>
        </div>

        {/* Anillas */}
        <div className="flex w-[40px] flex-col items-center justify-around py-[20px]">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="ring h-[14px] w-[34px]" />
          ))}
        </div>

        {/* Página derecha: folio de plástico 4x3 estilo carpeta TCG */}
        <div className="binder-page flex flex-1 flex-col gap-[8px] px-[16px] py-[12px]">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[13px] text-gold">COLECCION</span>
            <span className="font-pixel text-[8px] text-paper-shade">
              FOLIO {page + 1}/{pages}
            </span>
          </div>
          <motion.div
            key={page}
            className="sleeve-sheet grid flex-1 grid-cols-4 grid-rows-3"
            initial={{ rotateY: -70, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            style={{ transformOrigin: 'left center', transformPerspective: 900 }}
          >
            {Array.from({ length: PER_PAGE }, (_, i) => {
              const e = entries[i];
              const found = !!e && known.has(e.key);
              return (
                <div
                  key={e?.key ?? `empty-${i}`}
                  className="sleeve-pocket relative flex items-center justify-center"
                  onPointerEnter={() => e && found && setHover(entryInfo(e))}
                  onPointerLeave={() => setHover(null)}
                  onPointerDown={() => e && found && setHover(entryInfo(e))}
                >
                  {e && found ? (
                    <motion.div
                      className="sleeve-card relative cursor-help"
                      whileHover={{ scale: 1.08, y: -4, rotate: -1.5 }}
                      whileTap={{ scale: 1.12, y: -6 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                    >
                      {e.kind === 'card' ? (
                        <ScaledCard card={e.card} scale={0.92} />
                      ) : (
                        <div className="tarot-card p-[2px]">
                          <TarotIllustration id={e.id} pixel={2.25} />
                        </div>
                      )}
                    </motion.div>
                  ) : e ? (
                    <div className="sleeve-ghost relative flex h-[96px] w-[70px] items-center justify-center">
                      <div className="absolute inset-0 opacity-[0.12]">
                        <CardBack design={profile.cardBack} />
                      </div>
                      <span className="font-pixel relative text-[16px] text-paper/30">?</span>
                    </div>
                  ) : null}
                  {/* Plástico: brillo, ranura superior y reflejo */}
                  <div className="sleeve-gloss pointer-events-none absolute inset-0" />
                  <div className="sleeve-slot pointer-events-none absolute left-[6px] right-[6px] top-[5px]" />
                </div>
              );
            })}
          </motion.div>
          <div className="flex items-center justify-between">
            <button type="button" className="top-btn font-pixel text-[9px]" onClick={() => turn(-1)}>
              ◀ ANTERIOR
            </button>
            <span className="font-term text-[18px] text-paper-shade">
              {collected} DE {ALBUM.length} DESCUBIERTAS
            </span>
            <button type="button" className="top-btn font-pixel text-[9px]" onClick={() => turn(1)}>
              SIGUIENTE ▶
            </button>
          </div>
        </div>
      </motion.div>
      </div>
    </div>
  );
}
