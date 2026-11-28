import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import {
  createRun,
  discover,
  isRunOver,
  markRecorded,
  recordRunEnd,
  recordSessionStart,
  visibleAlbumKeys,
  type DeckId,
  type Difficulty,
  type RunState,
} from '../engine';
import { AppStateProvider, useApp } from '../game/AppState';
import { storage } from '../game/storage';
import { AlbumScreen } from './Album';
import { GameScreen } from './GameScreen';
import { MainMenu } from './MainMenu';
import { NewGame } from './NewGame';
import { PlayerBackContext } from './PlayingCard';
import { ProfileScreen } from './Profile';
import { SettingsModal } from './Settings';

type View = 'menu' | 'newgame' | 'profile' | 'album' | 'game';

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

export function Root() {
  return (
    <AppStateProvider>
      <Screens />
    </AppStateProvider>
  );
}

function Screens() {
  const { profile, setMeta } = useApp();
  const [run, setRun] = useState<RunState | null>(() => storage.loadRun());
  const [view, setView] = useState<View>('menu');

  // Autoguardado de la run activa después de cada cambio.
  useEffect(() => storage.saveRun(run), [run]);

  // Álbum: descubrir las cartas que el jugador va viendo.
  useEffect(() => {
    if (run) setMeta((m) => discover(m, visibleAlbumKeys(run)));
  }, [run, setMeta]);

  // Al terminar la partida, volcarla una sola vez a las estadísticas persistentes.
  useEffect(() => {
    if (run && isRunOver(run) && !run.recorded) {
      setMeta((m) => recordRunEnd(m, run));
      setRun(markRecorded(run));
    }
  }, [run, setMeta]);

  const startRun = useCallback(
    (deckId: DeckId, difficulty: Difficulty) => {
      setMeta(recordSessionStart);
      setRun(createRun(randomSeed(), { deckId, difficulty, name: profile.name }));
      setView('game');
    },
    [profile.name, setMeta],
  );

  const toMenu = useCallback(() => {
    // Una partida terminada ya no se puede continuar.
    setRun((r) => (r && isRunOver(r) ? null : r));
    setView('menu');
  }, []);

  const savedRun = run && !isRunOver(run) ? run : null;

  return (
    <PlayerBackContext.Provider value={profile.cardBack}>
      <AnimatePresence initial={false}>
        <motion.div key={view} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} transition={{ duration: 0.2 }}>
          {view === 'menu' && (
            <MainMenu
              savedRun={savedRun}
              onContinue={() => setView('game')}
              onNewGame={() => setView('newgame')}
              onProfile={() => setView('profile')}
              onAlbum={() => setView('album')}
            />
          )}
          {view === 'newgame' && <NewGame onStart={startRun} onBack={() => setView('menu')} />}
          {view === 'profile' && <ProfileScreen onBack={() => setView('menu')} />}
          {view === 'album' && <AlbumScreen onBack={() => setView('menu')} />}
          {view === 'game' && run && (
            <GameScreen
              run={run}
              setRun={setRun}
              onNewRun={() => {
                setRun(null);
                setView('newgame');
              }}
              onMenu={toMenu}
            />
          )}
        </motion.div>
      </AnimatePresence>
      <SettingsModal onExitToMenu={view === 'game' ? toMenu : undefined} />
    </PlayerBackContext.Provider>
  );
}
