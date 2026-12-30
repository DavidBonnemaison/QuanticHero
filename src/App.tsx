import type React from 'react';
import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import styles from './App.module.css';
import { soundManager } from './audio/SoundManager';
import Menu from './components/Menu';
import PwaUpdateToast from './components/PwaUpdateToast';
import { getLevelMetadata, loadLevel } from './data/levels';
import { generateDailyIsotope } from './services/DailyIsotopeService';
import { setNavigator } from './shims/navigation';
import { useGameStore } from './store';
import { decodeDuelFromUrl } from './tools/levelCodec';
import { useReducedMotion } from './tools/useReducedMotion';

const Game = lazy(() => import('./Game'));
const AcceleratorMode = lazy(() => import('./components/AcceleratorMode'));
const Explanation = lazy(() => import('./components/Explanation'));
const LevelFinished = lazy(() => import('./components/LevelFinished'));
const Levels = lazy(() => import('./components/LevelSelection'));

function getRouteDepth(pathname: string): number {
  if (pathname === '/') return 0;
  if (pathname === '/levels' || pathname === '/accelerator') return 1;
  if (pathname === '/done') return 3;
  return 2;
}

const DEFAULT_ATOM_HUE = '#52C4D6';
const DEFAULT_ATOM_ANTI_HUE = '#D9A13B';

const AtomThemeSync: React.FC = () => {
  const currentLevel = useGameStore((state) => state.currentLevel);
  const sharedLevel = useGameStore((state) => state.sharedLevel);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = sharedLevel ? null : getLevelMetadata(currentLevel);
    const hue = sharedLevel?.hue || meta?.hue || DEFAULT_ATOM_HUE;
    const antiHue = sharedLevel?.antiHue || meta?.antiHue || DEFAULT_ATOM_ANTI_HUE;
    document.documentElement.style.setProperty('--atom-hue', hue);
    document.documentElement.style.setProperty('--atom-anti-hue', antiHue);
  }, [currentLevel, sharedLevel]);

  return null;
};

const NavigationSync: React.FC = () => {
  const navigate = useNavigate();
  useEffect(() => {
    setNavigator(navigate);
    return () => setNavigator(null);
  }, [navigate]);
  return null;
};

const SharedLevelSync: React.FC = () => {
  const navigate = useNavigate();
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromLocation = () => {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash.includes('duel=') || search.includes('duel=')) {
        const duel = decodeDuelFromUrl(hash.includes('duel=') ? hash : search);
        if (duel) {
          const store = useGameStore.getState();
          store.setActiveDuel(duel);
          if (duel.kind === 'campaign') {
            store.updateCurrentLevel(duel.levelId);
            store.setSharedLevel(null);
            void loadLevel(duel.levelId);
          } else if (duel.kind === 'daily') {
            void generateDailyIsotope(duel.dateKey).then((dailyLevel) => {
              useGameStore.getState().setSharedLevel(dailyLevel);
            });
          } else {
            store.setSharedLevel(duel.level);
          }
          if (window.location.pathname !== '/game') {
            const suffix = hash.includes('duel=') ? hash : search;
            navigate(`/game${suffix}`, { replace: true });
          }
        }
      }
    };

    syncFromLocation();
    window.addEventListener('hashchange', syncFromLocation);
    return () => window.removeEventListener('hashchange', syncFromLocation);
  }, [navigate]);
  return null;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const reducedEffects = useReducedMotion();
  const prevDepthRef = useRef<number>(getRouteDepth(location.pathname));
  const currentDepth = getRouteDepth(location.pathname);
  const directionClass =
    currentDepth < prevDepthRef.current
      ? styles.screenTransitionBack
      : styles.screenTransitionForward;
  useEffect(() => {
    prevDepthRef.current = currentDepth;
  }, [currentDepth]);

  return (
    <div
      key={location.pathname}
      data-testid="screen-transition"
      className={
        reducedEffects ? styles.screenStatic : `${styles.screenTransition} ${directionClass}`
      }
    >
      <Suspense fallback={<div className={styles.loadingFallback} aria-busy="true" />}>
        <Routes location={location}>
          <Route path="/" element={<Menu />} />
          <Route path="/levels" element={<Levels />} />
          <Route path="/modes" element={<Navigate to="/accelerator" replace />} />
          <Route path="/accelerator" element={<AcceleratorMode />} />
          <Route path="/game" element={<Game />} />
          <Route path="/game/chrono/:chronoId" element={<Game />} />
          <Route
            path="/game/schrodinger/:schrodingerId"
            element={<Navigate to="/levels" replace />}
          />
          <Route path="/daily" element={<Game isDaily />} />
          <Route path="/done" element={<LevelFinished />} />
          <Route path="/explanation" element={<Explanation />} />
          <Route path="*" element={<Menu />} />
        </Routes>
      </Suspense>
    </div>
  );
};

const DocumentLangSync: React.FC = () => {
  const locale = useGameStore((state) => state.locale);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
};

const SoundLifecycleSync: React.FC = () => {
  useEffect(() => {
    soundManager.init();
  }, []);
  return null;
};

export const App: React.FC = () => {
  return (
    <div className={styles.container}>
      <BrowserRouter>
        <SoundLifecycleSync />
        <DocumentLangSync />
        <AtomThemeSync />
        <NavigationSync />
        <SharedLevelSync />
        <AnimatedRoutes />
        <PwaUpdateToast />
      </BrowserRouter>
    </div>
  );
};

export default App;
