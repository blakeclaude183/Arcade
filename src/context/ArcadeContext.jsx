import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as arcade from '../services/arcade.js';
import AchievementToasts from '../components/AchievementToasts.jsx';
import AuthModal from '../components/AuthModal.jsx';

const Ctx = createContext(null);

/**
 * Wrap the app once (inside the router):
 *   <ArcadeProvider><App /></ArcadeProvider>
 * Then anywhere: const { user, online, openAuth, logout } = useArcade();
 */
export function ArcadeProvider({ children }) {
  const state = useSyncExternalStore(
    (cb) => arcade.on('user', cb),
    arcade.getState,
  );
  const [authMode, setAuthMode] = useState(null); // null | 'login' | 'register'

  useEffect(() => {
    arcade.init();
  }, []);

  const value = {
    ...state,
    openAuth: (mode = 'login') => setAuthMode(mode),
    closeAuth: () => setAuthMode(null),
    logout: arcade.logout,
    updateProfile: arcade.updateProfile,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {authMode && <AuthModal mode={authMode} onMode={setAuthMode} onClose={() => setAuthMode(null)} />}
      <AchievementToasts />
    </Ctx.Provider>
  );
}

export function useArcade() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useArcade must be used inside <ArcadeProvider>');
  return v;
}

/** Re-renders when favorites / recent / plays / best change (any tab of this app). */
export function useLocalArcadeData() {
  const [, force] = useState(0);
  useEffect(() => {
    const bump = () => force((n) => n + 1);
    const off = arcade.on('storage', bump);
    window.addEventListener('storage', bump); // other browser tabs
    return () => {
      off();
      window.removeEventListener('storage', bump);
    };
  }, []);
  return {
    favorites: arcade.getFavorites(),
    recent: arcade.getRecent(),
    plays: arcade.getPlays(),
    best: arcade.getBest(),
  };
}

/**
 * For GamePage: records the play on mount and gives you the callbacks to pass
 * to the game's start(container, api).
 *
 *   const session = useGameSession(game.id);
 *   game.start(el, { onGameOver: session.onGameOver, onScore: session.onScore });
 *   {session.result && <GameOverBanner {...session.result} />}
 */
export function useGameSession(gameId) {
  const startedAt = useRef(Date.now());
  const [result, setResult] = useState(null); // { score, isPersonalBest, personalBest, rank, submitted }
  const [liveScore, setLiveScore] = useState(0);

  useEffect(() => {
    if (!gameId) return;
    startedAt.current = Date.now();
    setResult(null);
    setLiveScore(0);
    arcade.recordPlay(gameId);
  }, [gameId]);

  const onScore = useCallback((score) => setLiveScore(score), []);
  const onGameOver = useCallback(
    async (score, meta = {}) => {
      const r = await arcade.reportScore(gameId, score, { durationMs: Date.now() - startedAt.current, ...meta });
      setResult({ score, ...r });
      return r;
    },
    [gameId],
  );
  // call when the player hits "play again" inside the same page
  const restart = useCallback(() => {
    startedAt.current = Date.now();
    setResult(null);
    setLiveScore(0);
    arcade.recordPlay(gameId);
  }, [gameId]);

  return { onScore, onGameOver, restart, result, liveScore };
}
