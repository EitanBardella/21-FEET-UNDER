import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DECK_ORDER,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  STARTER_DECKS,
  isDeckUnlocked,
  isDifficultyUnlocked,
  type DeckId,
  type Difficulty,
  type MetaStats,
} from '../engine';
import { useApp } from '../game/AppState';
import { sfx } from '../audio/sfx';
import { PixelSprite } from './PixelSprite';
import { BackButton, SettingsButton } from './Settings';
import { COLORS } from './sprites';

// ---------------------------------------------------------------------------
// Disquete 3.5" (16x16) con etiqueta "21 FEET UNDER"
// ---------------------------------------------------------------------------

const FLOPPY = [
  'kkkkkkkkkkkkkkk.',
  'kbbbqqqqqqqbbbbk',
  'kbbbqqkkqqqbbbbk',
  'kbbbqqkkqqqbbbbk',
  'kbbbqqkkqqqbbbbk',
  'kbbbqqqqqqqbbbbk',
  'kbbbbbbbbbbbbbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbppppppppppbbk',
  'kbbbbbbbbbbbbbbk',
  'kkkkkkkkkkkkkkkk',
];
const FLOPPY_PAL = { k: COLORS.ink, b: '#2b3a4e', q: '#8a9399', p: COLORS.paper };
const FLOPPY_PX = 7;
const FLOPPY_SIZE = 16 * FLOPPY_PX;

function Floppy() {
  return (
    <div className="relative" style={{ width: FLOPPY_SIZE, height: FLOPPY_SIZE }}>
      <PixelSprite rows={FLOPPY} palette={FLOPPY_PAL} pixel={FLOPPY_PX} />
      {/* Etiqueta */}
      <div className="absolute flex flex-col items-center justify-center gap-[2px]" style={{ left: 3 * FLOPPY_PX, top: 7 * FLOPPY_PX, width: 10 * FLOPPY_PX, height: 7 * FLOPPY_PX }}>
        <span className="font-pixel text-[9px] leading-none text-stand">21</span>
        <span className="font-pixel text-[6px] leading-none text-ink">FEET UNDER</span>
        <div className="mt-[2px] h-[2px] w-[56px] bg-gold" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Geometría de la estación de trabajo (escenario 960x540)
// ---------------------------------------------------------------------------

const MONITOR = { x: 14, y: 62, w: 606, h: 416 };
const SCREEN = { x: 30, y: 24, w: 546, h: 324 };
const TOWER = { x: 650, y: 104, w: 284, h: 420 };
const SLOT = { x: TOWER.x + 62, y: TOWER.y + 176, w: 160 };
const FLOPPY_X = SLOT.x + SLOT.w / 2 - FLOPPY_SIZE / 2;
const FLOPPY_FLOAT_Y = TOWER.y - 6;

type Stage = 'disk' | 'inserting' | 'booting' | 'window';

interface Props {
  onStart: (deckId: DeckId, difficulty: Difficulty) => void;
  onBack: () => void;
}

export function NewGame({ onStart, onBack }: Props) {
  const { meta, openSettings } = useApp();
  const [stage, setStage] = useState<Stage>('disk');
  const [driveLed, setDriveLed] = useState(false);
  const [deckId, setDeckId] = useState<DeckId>('clasico');
  const [difficulty, setDifficulty] = useState<Difficulty>('seguro');
  const disk = useAnimationControls();
  const started = useRef(false);

  const insert = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    sfx.unlock();
    setStage('inserting');
    // 1) Se alinea con la ranura
    sfx.slide();
    await disk.start({ x: FLOPPY_X, y: SLOT.y - FLOPPY_SIZE + 14, rotate: 0, transition: { duration: 0.45, ease: 'easeOut' } });
    // 2) Se desliza hacia adentro
    sfx.diskInsert();
    await disk.start({ y: SLOT.y + 6, transition: { duration: 0.55, ease: 'easeIn' } });
    setDriveLed(true);
    sfx.disk();
    setStage('booting');
  }, [disk]);

  // Animación de flotación inicial y auto-inserción si el jugador no toca el disquete.
  useEffect(() => {
    void disk.start({ x: FLOPPY_X, y: FLOPPY_FLOAT_Y, rotate: -6, transition: { duration: 0 } });
    const t = setTimeout(() => void insert(), 2600);
    return () => clearTimeout(t);
  }, [disk, insert]);

  useEffect(() => {
    if (stage !== 'booting') return;
    const t = setTimeout(() => {
      sfx.boot();
      setDriveLed(false);
      setStage('window');
    }, 1700);
    return () => clearTimeout(t);
  }, [stage]);

  const screenOn = stage === 'booting' || stage === 'window';

  return (
    <div className="felt absolute inset-0 overflow-hidden">
      <BackButton label="VOLVER" onClick={onBack} />
      <SettingsButton floating onClick={() => openSettings(true)} />
      {/* Escena de 960 centrada; el tapete y los botones de arriba van de borde a borde. */}
      <div className="stage-center">

      {/* ---------- Monitor CRT (65%) ---------- */}
      <div className="crt-case absolute z-10" style={{ left: MONITOR.x, top: MONITOR.y, width: MONITOR.w, height: MONITOR.h }}>
        <div className="crt-screen absolute overflow-hidden" style={{ left: SCREEN.x, top: SCREEN.y, width: SCREEN.w, height: SCREEN.h }}>
          <AnimatePresence>
            {stage === 'booting' && <BootText key="boot" />}
            {stage === 'window' && (
              <motion.div key="desk" className="absolute inset-0 bg-[#1f4a4d]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Win95Window
                  meta={meta}
                  deckId={deckId}
                  difficulty={difficulty}
                  onDeck={setDeckId}
                  onDifficulty={setDifficulty}
                  onStart={() => {
                    sfx.buy();
                    onStart(deckId, difficulty);
                  }}
                  onCancel={onBack}
                />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="crt-scanlines pointer-events-none absolute inset-0" />
          <AnimatePresence>{!screenOn && <motion.div className="pointer-events-none absolute inset-0 bg-[#0c0f0e]" exit={{ opacity: 0 }} />}</AnimatePresence>
        </div>
        {/* Bisel inferior */}
        <div className="absolute flex items-center gap-[10px]" style={{ left: 34, top: MONITOR.h - 54 }}>
          <span className="font-pixel text-[10px] text-[#6b6458]">21 FEET UNDER</span>
          <span className="font-pixel text-[8px] text-[#8f877a]">· VGA 14"</span>
        </div>
        <div className="absolute flex items-center gap-[14px]" style={{ right: 34, top: MONITOR.h - 58 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[6px] w-[14px] bg-[#9d9483] shadow-[0_2px_0_#6b6458]" />
          ))}
          <motion.div
            className="h-[10px] w-[10px]"
            animate={{ background: screenOn ? '#7fd04f' : '#3a3d34', boxShadow: screenOn ? '0 0 8px #7fd04f' : '0 0 0 transparent' }}
          />
          <div className="crt-power flex h-[26px] w-[26px] items-center justify-center">
            <div className="h-[10px] w-[4px] bg-[#6b6458]" />
          </div>
        </div>
      </div>
      {/* Pie del monitor */}
      <div className="crt-stand absolute z-0" style={{ left: 230, top: MONITOR.y + MONITOR.h, width: 170, height: 18 }} />
      <div className="crt-case absolute z-0" style={{ left: 170, top: MONITOR.y + MONITOR.h + 18, width: 290, height: 14 }} />

      {/* ---------- Torre (35%) ---------- */}
      <ChipStack />
      <div className="crt-case absolute z-10" style={{ left: TOWER.x, top: TOWER.y, width: TOWER.w, height: TOWER.h }}>
        {/* Unidad de CD */}
        <div className="drive-bay absolute" style={{ left: 22, top: 34, width: TOWER.w - 44, height: 48 }}>
          <div className="absolute left-[14px] right-[50px] top-[20px] h-[6px] bg-[#9d9483] shadow-[0_2px_0_#6b6458]" />
          <div className="absolute right-[14px] top-[16px] h-[12px] w-[22px] bg-[#b5ac9a] shadow-[inset_-2px_-2px_0_#8f877a]" />
          <span className="font-pixel absolute left-[14px] top-[6px] text-[6px] text-[#8f877a]">CD-ROM 4X</span>
        </div>
        {/* Disquetera 3.5" */}
        <div className="drive-bay absolute" style={{ left: 22, top: SLOT.y - TOWER.y - 22, width: TOWER.w - 44, height: 60 }}>
          <span className="font-pixel absolute left-[14px] top-[6px] text-[6px] text-[#8f877a]">3.5" 1.44MB</span>
          <div className="absolute bg-ink" style={{ left: SLOT.x - TOWER.x - 22, top: 20, width: SLOT.w, height: 8 }} />
          <div className="absolute h-[10px] w-[24px] bg-[#b5ac9a] shadow-[inset_-2px_-2px_0_#8f877a]" style={{ right: 14, top: 38 }} />
          <motion.div
            className="absolute h-[6px] w-[12px]"
            style={{ left: 14, top: 40 }}
            animate={driveLed ? { background: ['#7fd04f', '#2f4a22', '#7fd04f'] } : { background: '#2f4a22' }}
            transition={driveLed ? { duration: 0.18, repeat: Infinity } : undefined}
          />
        </div>
        {/* Rejillas, encendido y etiqueta */}
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="absolute h-[4px] bg-[#9d9483]" style={{ left: 40, right: 40, top: 290 + i * 12 }} />
        ))}
        <div className="absolute flex items-center gap-[10px]" style={{ left: 30, bottom: 22 }}>
          <div className="crt-power flex h-[26px] w-[26px] items-center justify-center">
            <div className="h-[10px] w-[4px] bg-[#6b6458]" />
          </div>
          <motion.div className="h-[8px] w-[8px]" animate={{ background: '#7fd04f', boxShadow: '0 0 6px #7fd04f' }} />
          <span className="font-pixel text-[7px] text-[#8f877a]">TURBO 66MHZ</span>
        </div>
      </div>

      {/* ---------- Disquete: recortado en la línea de la ranura para "entrar" ---------- */}
      <div className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden" style={{ width: 960, height: SLOT.y - 2 }}>
        <motion.button
          type="button"
          className="pointer-events-auto absolute left-0 top-0"
          animate={disk}
          whileHover={stage === 'disk' ? { scale: 1.06 } : undefined}
          onClick={() => void insert()}
        >
          <motion.div animate={stage === 'disk' ? { y: [0, -8, 0] } : { y: 0 }} transition={stage === 'disk' ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}>
            <Floppy />
          </motion.div>
        </motion.button>
      </div>
      {/* Sin AnimatePresence: un exit heredaría el repeat infinito y el aviso nunca se desmontaría. */}
      {stage === 'disk' ? (
        <motion.span
          key="hint"
          className="font-pixel absolute z-30 text-center text-[10px] leading-relaxed text-stand"
          style={{ left: TOWER.x, top: SLOT.y - 56, width: TOWER.w }}
          animate={{ opacity: [1, 0.35, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        >
          ▲ TOCA EL DISQUETE ▲
        </motion.span>
      ) : (
        <motion.span
          key="status"
          className="font-pixel absolute z-30 text-center text-[7px] text-[#8f877a]"
          style={{ left: TOWER.x, top: SLOT.y - 40, width: TOWER.w }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {stage === 'window' ? 'DISCO INSERTADO' : 'LEYENDO...'}
        </motion.span>
      )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Pila de fichas de póker sobre el gabinete. */
function ChipStack() {
  const chips = [COLORS.stand, COLORS.hit, COLORS.gold, COLORS.ink, COLORS.stand, COLORS.gold];
  return (
    <div className="absolute z-[11]" style={{ left: TOWER.x + 200, top: TOWER.y - chips.length * 9 - 2 }}>
      {chips.map((c, i) => (
        <div
          key={i}
          className="absolute flex justify-around"
          style={{
            left: (i % 2) * 3 - 1,
            top: i * 9,
            width: 74,
            height: 11,
            background: c,
            boxShadow: '0 0 0 2px #1d1c21, inset 0 -3px 0 rgba(0,0,0,0.3)',
          }}
        >
          {[0, 1, 2].map((s) => (
            <div key={s} className="h-full w-[6px] bg-paper/80" />
          ))}
        </div>
      ))}
    </div>
  );
}

function BootText() {
  const lines = ['21FEET-DOS V4.0', 'LEYENDO DISQUETE A:\\ ...', 'CARGANDO MAZOS.DAT ............ OK', 'CARGANDO CRUPIER.EXE .......... OK', 'MONTANDO LA MESA ...'];
  return (
    <motion.div className="absolute inset-0 flex flex-col items-start gap-[8px] p-[18px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute left-0 right-0 top-1/2 h-[2px] bg-paper" initial={{ scaleX: 0 }} animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ duration: 0.6 }} />
      {lines.map((l, i) => (
        <motion.span key={l} className="font-term text-[24px] leading-none text-[#7fa8a8]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 + i * 0.25 }}>
          {l}
        </motion.span>
      ))}
    </motion.div>
  );
}

const LOCK = ['.###.', '#...#', '#####', '##.##', '#####'];

function Win95Window(props: {
  meta: MetaStats;
  deckId: DeckId;
  difficulty: Difficulty;
  onDeck: (d: DeckId) => void;
  onDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const { meta, deckId, difficulty } = props;
  const deck = STARTER_DECKS[deckId];
  const diff = DIFFICULTIES[difficulty];
  return (
    <motion.div
      className="win-window absolute flex flex-col"
      style={{ left: 8, top: 8, width: SCREEN.w - 16, height: SCREEN.h - 16 }}
      initial={{ scale: 0.2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <div className="win-title flex h-[24px] items-center justify-between px-[6px]">
        <span className="font-pixel text-[9px] text-paper">NUEVA_PARTIDA.EXE · 21 FEET UNDER</span>
        <button type="button" className="win-btn font-pixel flex h-[16px] w-[18px] items-center justify-center text-[8px]" onClick={props.onCancel}>
          X
        </button>
      </div>
      <div className="flex min-h-0 flex-1 gap-[10px] p-[10px]">
        {/* Mazos */}
        <div className="flex w-[250px] flex-col gap-[5px]">
          <span className="font-pixel text-[9px] text-ink">MAZO INICIAL</span>
          <div className="win-inset flex flex-1 flex-col gap-[3px] bg-paper p-[4px]">
            {DECK_ORDER.map((id) => {
              const d = STARTER_DECKS[id];
              const open = isDeckUnlocked(meta, id);
              const sel = id === deckId;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!open}
                  className="flex flex-col items-start gap-[2px] px-[5px] py-[4px] text-left disabled:cursor-not-allowed"
                  style={{ background: sel ? COLORS.hit : 'transparent', color: sel ? COLORS.paper : open ? COLORS.ink : '#8f877a' }}
                  onClick={() => {
                    sfx.select();
                    props.onDeck(id);
                  }}
                >
                  <span className="font-pixel flex items-center gap-[5px] text-[9px] leading-[12px]">
                    {!open && <PixelSprite rows={LOCK} palette={{ '#': '#8f877a' }} pixel={2} />}
                    {d.name}
                  </span>
                  <span className="font-term text-[15px] leading-[13px]">{open ? d.description : `REQ: ${d.unlock}`}</span>
                </button>
              );
            })}
          </div>
        </div>
        {/* Dificultad */}
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="font-pixel text-[9px] text-ink">DIFICULTAD</span>
          <div className="win-groupbox flex flex-1 flex-col justify-between p-[7px]">
            {DIFFICULTY_ORDER.map((id) => {
              const d = DIFFICULTIES[id];
              const open = isDifficultyUnlocked(meta, id);
              const sel = id === difficulty;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!open}
                  className="flex items-start gap-[6px] text-left disabled:cursor-not-allowed"
                  onClick={() => {
                    sfx.select();
                    props.onDifficulty(id);
                  }}
                >
                  {open ? (
                    <span className="win-radio mt-[2px] flex h-[11px] w-[11px] shrink-0 items-center justify-center">{sel && <span className="h-[5px] w-[5px] bg-ink" />}</span>
                  ) : (
                    <span className="mt-[1px] shrink-0">
                      <PixelSprite rows={LOCK} palette={{ '#': '#6b6458' }} pixel={2} />
                    </span>
                  )}
                  <span className="flex min-w-0 flex-col">
                    <span className="font-pixel text-[8px] leading-[11px]" style={{ color: open ? COLORS.ink : '#6b6458' }}>
                      {d.name}
                    </span>
                    <span className="font-term truncate text-[15px] leading-[13px]" style={{ color: open ? '#3a3d44' : '#7d766a' }}>
                      {open ? d.description : `REQ: ${d.unlock}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-[8px] px-[10px] pb-[10px]">
        <span className="font-term mr-auto text-[16px] leading-none text-[#3a3d44]">
          {deck.maxHp} PV · {deck.coins} MONEDAS · RIVALES x{diff.hpMult.toFixed(2).replace('.', ',')} PV
        </span>
        <button type="button" className="win-btn font-pixel px-[16px] py-[7px] text-[9px]" onClick={props.onStart}>
          INICIAR
        </button>
        <button
          type="button"
          className="win-btn font-pixel px-[16px] py-[7px] text-[9px]"
          onClick={() => {
            sfx.button();
            props.onCancel();
          }}
        >
          CANCELAR
        </button>
      </div>
    </motion.div>
  );
}
