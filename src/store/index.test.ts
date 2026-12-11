import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadLevel } from '../data/levels';
import type { LevelData } from '../types';
import { getEffectiveLevel, getNextLevelId, isEntanglementLevelId, useGameStore } from './index';

describe('useGameStore', () => {
  beforeAll(async () => {
    await Promise.all([loadLevel(1), loadLevel(2)]);
  });

  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({
      currentLevel: 0,
      maxLevel: 1,
      maxEntanglementLevel: 110,
      scores: {},
      customLevels: null,
      isMuted: false,
      hapticsEnabled: true,
      reducedEffects: false,
      ghostMode: 'swarm',
      ghostEnabled: true,
      locale: 'en'
    });
  });

  describe('initial state', () => {
    it('has expected default values', () => {
      const state = useGameStore.getState();
      expect(state.currentLevel).toBe(0);
      expect(state.maxLevel).toBe(1);
      expect(state.scores).toEqual({});
      expect(state.customLevels).toBeNull();
      expect(state.isMuted).toBe(false);
      expect(state.hapticsEnabled).toBe(true);
      expect(state.reducedEffects).toBe(false);
      expect(state.ghostMode).toBe('swarm');
      expect(state.ghostEnabled).toBe(true);
      expect(state.locale).toBe('en');
    });
  });

  describe('actions', () => {
    it('updates current level via updateCurrentLevel', () => {
      useGameStore.getState().updateCurrentLevel(4);
      expect(useGameStore.getState().currentLevel).toBe(4);
    });

    it('updates max level via updateMaxLevel', () => {
      useGameStore.getState().updateMaxLevel(7);
      expect(useGameStore.getState().maxLevel).toBe(7);
    });

    it('resets currentLevel and maxLevel via resetGame', () => {
      useGameStore.getState().updateCurrentLevel(5);
      useGameStore.getState().updateMaxLevel(8);
      useGameStore.getState().resetGame();

      expect(useGameStore.getState().currentLevel).toBe(0);
      expect(useGameStore.getState().maxLevel).toBe(1);
    });

    it('toggles mute status via toggleMute and sets via setMuted', () => {
      expect(useGameStore.getState().isMuted).toBe(false);
      useGameStore.getState().toggleMute();
      expect(useGameStore.getState().isMuted).toBe(true);
      useGameStore.getState().toggleMute();
      expect(useGameStore.getState().isMuted).toBe(false);

      useGameStore.getState().setMuted(true);
      expect(useGameStore.getState().isMuted).toBe(true);
      useGameStore.getState().setMuted(false);
      expect(useGameStore.getState().isMuted).toBe(false);
    });

    it('toggles haptics via toggleHaptics and sets via setHapticsEnabled', () => {
      expect(useGameStore.getState().hapticsEnabled).toBe(true);
      useGameStore.getState().toggleHaptics();
      expect(useGameStore.getState().hapticsEnabled).toBe(false);
      useGameStore.getState().toggleHaptics();
      expect(useGameStore.getState().hapticsEnabled).toBe(true);

      useGameStore.getState().setHapticsEnabled(false);
      expect(useGameStore.getState().hapticsEnabled).toBe(false);
      useGameStore.getState().setHapticsEnabled(true);
      expect(useGameStore.getState().hapticsEnabled).toBe(true);
    });

    it('toggles reducedEffects via toggleReducedEffects and sets via setReducedEffects', () => {
      expect(useGameStore.getState().reducedEffects).toBe(false);
      useGameStore.getState().toggleReducedEffects();
      expect(useGameStore.getState().reducedEffects).toBe(true);
      useGameStore.getState().toggleReducedEffects();
      expect(useGameStore.getState().reducedEffects).toBe(false);

      useGameStore.getState().setReducedEffects(true);
      expect(useGameStore.getState().reducedEffects).toBe(true);
      useGameStore.getState().setReducedEffects(false);
      expect(useGameStore.getState().reducedEffects).toBe(false);
    });

    it('toggles ghost replay via toggleGhost and sets via setGhostEnabled', () => {
      expect(useGameStore.getState().ghostMode).toBe('swarm');
      expect(useGameStore.getState().ghostEnabled).toBe(true);
      useGameStore.getState().toggleGhost();
      expect(useGameStore.getState().ghostMode).toBe('optimal');
      expect(useGameStore.getState().ghostEnabled).toBe(true);
      useGameStore.getState().toggleGhost();
      expect(useGameStore.getState().ghostMode).toBe('off');
      expect(useGameStore.getState().ghostEnabled).toBe(false);
      useGameStore.getState().toggleGhost();
      expect(useGameStore.getState().ghostMode).toBe('swarm');
      expect(useGameStore.getState().ghostEnabled).toBe(true);

      useGameStore.getState().setGhostEnabled(false);
      expect(useGameStore.getState().ghostMode).toBe('off');
      expect(useGameStore.getState().ghostEnabled).toBe(false);
      useGameStore.getState().setGhostEnabled(true);
      expect(useGameStore.getState().ghostMode).toBe('swarm');
      expect(useGameStore.getState().ghostEnabled).toBe(true);
    });

    it('updates and toggles locale via setLocale and toggleLocale', () => {
      expect(useGameStore.getState().locale).toBe('en');
      useGameStore.getState().toggleLocale();
      expect(useGameStore.getState().locale).toBe('fr');
      useGameStore.getState().toggleLocale();
      expect(useGameStore.getState().locale).toBe('en');

      useGameStore.getState().setLocale('fr');
      expect(useGameStore.getState().locale).toBe('fr');
    });
  });

  describe('levelProgression helpers', () => {
    it('classifies only levels 110..114 as entanglement levels', () => {
      expect(isEntanglementLevelId(109)).toBe(false);
      expect(isEntanglementLevelId(110)).toBe(true);
      expect(isEntanglementLevelId(114)).toBe(true);
      expect(isEntanglementLevelId(115)).toBe(false);
      expect(isEntanglementLevelId(118)).toBe(false);
    });

    it('computes next level IDs cleanly across the 109 -> 115 Classic jump', () => {
      expect(getNextLevelId(108)).toBe(109);
      expect(getNextLevelId(109)).toBe(115);
      expect(getNextLevelId(110)).toBe(111);
      expect(getNextLevelId(114)).toBeNull();
      expect(getNextLevelId(115)).toBe(116);
      expect(getNextLevelId(118)).toBeNull();
    });
  });

  describe('recordScore and progression', () => {
    it('records first score and advances maxLevel to level + 1', () => {
      useGameStore.getState().recordScore(1, 15000);

      const state = useGameStore.getState();
      expect(state.scores[1]).toEqual({
        last: 15000,
        best: 15000,
        objectivesCount: 1
      });
      expect(state.maxLevel).toBe(2);
    });

    it('calculates best score automatically when a faster time is achieved', () => {
      useGameStore.getState().recordScore(1, 20000);
      expect(useGameStore.getState().scores[1].best).toBe(20000);

      // Faster time (lower ms)
      useGameStore.getState().recordScore(1, 14000);
      expect(useGameStore.getState().scores[1].last).toBe(14000);
      expect(useGameStore.getState().scores[1].best).toBe(14000);

      // Slower time should not overwrite best
      useGameStore.getState().recordScore(1, 18000);
      expect(useGameStore.getState().scores[1].last).toBe(18000);
      expect(useGameStore.getState().scores[1].best).toBe(14000);
    });

    it('saves ghostTrajectory on new record and preserves it on slower runs', () => {
      const traj1 = 'v1|0,100,200,0,i;66,20,0,0,r';
      const traj2 = 'v1|0,100,200,0,i;66,35,0,0,r';
      const traj3 = 'v1|0,100,200,0,i;66,10,0,0,r';

      // First run (record)
      useGameStore.getState().recordScore(1, 15000, traj1);
      expect(useGameStore.getState().scores[1].ghostTrajectory).toBe(traj1);

      // Slower run does not overwrite record trajectory
      useGameStore.getState().recordScore(1, 18000, traj2);
      expect(useGameStore.getState().scores[1].ghostTrajectory).toBe(traj1);

      // Faster run updates record trajectory
      useGameStore.getState().recordScore(1, 12000, traj3);
      expect(useGameStore.getState().scores[1].best).toBe(12000);
      expect(useGameStore.getState().scores[1].ghostTrajectory).toBe(traj3);
    });

    it('saves ghost trajectory directly via saveGhostTrajectory', () => {
      useGameStore.getState().recordScore(2, 25000);
      const customTraj = 'v1|0,50,50,0,i';
      useGameStore.getState().saveGhostTrajectory(2, customTraj);

      expect(useGameStore.getState().scores[2].ghostTrajectory).toBe(customTraj);
    });

    it('does not lower maxLevel when playing an earlier level', () => {
      useGameStore.getState().updateMaxLevel(5);
      useGameStore.getState().recordScore(2, 10000);

      expect(useGameStore.getState().maxLevel).toBe(5);
    });

    it('does not advance maxLevel if score is 0', () => {
      useGameStore.getState().recordScore(1, 0);
      expect(useGameStore.getState().maxLevel).toBe(1);
    });

    it('advances maxEntanglementLevel without affecting classic maxLevel when completing an entangled level', () => {
      useGameStore.setState({ maxLevel: 3, maxEntanglementLevel: 110 });
      useGameStore.getState().recordScore(110, 18500);

      const state = useGameStore.getState();
      expect(state.scores[110].best).toBe(18500);
      expect(state.maxEntanglementLevel).toBe(111);
      expect(state.maxLevel).toBe(3); // classic maxLevel unchanged
    });

    it('caps maxEntanglementLevel at 114 when completing level 114 without affecting maxLevel', () => {
      useGameStore.setState({ maxLevel: 10, maxEntanglementLevel: 114 });
      useGameStore.getState().recordScore(114, 19000);

      const state = useGameStore.getState();
      expect(state.maxEntanglementLevel).toBe(114);
      expect(state.maxLevel).toBe(10);
    });

    it('jumps maxLevel from 109 directly to 115 on completing level 109', () => {
      useGameStore.setState({ maxLevel: 109, maxEntanglementLevel: 110 });
      useGameStore.getState().recordScore(109, 14500);

      const state = useGameStore.getState();
      expect(state.maxLevel).toBe(115);
      expect(state.maxEntanglementLevel).toBe(110);
    });

    it('advances classic maxLevel normally for levels 115..118 without touching maxEntanglementLevel', () => {
      useGameStore.setState({ maxLevel: 115, maxEntanglementLevel: 110 });
      useGameStore.getState().recordScore(115, 16000);

      expect(useGameStore.getState().maxLevel).toBe(116);
      expect(useGameStore.getState().maxEntanglementLevel).toBe(110);

      useGameStore.getState().recordScore(116, 15500);
      useGameStore.getState().recordScore(117, 15000);
      expect(useGameStore.getState().maxLevel).toBe(118);
      expect(useGameStore.getState().maxEntanglementLevel).toBe(110);
    });

    it('updates maxEntanglementLevel via updateMaxEntanglementLevel', () => {
      useGameStore.getState().updateMaxEntanglementLevel(113);
      expect(useGameStore.getState().maxEntanglementLevel).toBe(113);
    });

    it('persists coherentRun and bestStyleScore via recordScore and recordCoherenceResult', () => {
      useGameStore.getState().recordScore(1, 14000, undefined, {
        coherentRun: true,
        styleScore: 280
      });
      expect(useGameStore.getState().scores[1]).toMatchObject({
        best: 14000,
        last: 14000,
        coherentRun: true,
        bestStyleScore: 280,
        lastStyleScore: 280
      });

      // Subsequent non-coherent run preserves coherentRun and higher bestStyleScore
      useGameStore.getState().recordScore(1, 15000, undefined, {
        coherentRun: false,
        styleScore: 120
      });
      expect(useGameStore.getState().scores[1]).toMatchObject({
        coherentRun: true,
        bestStyleScore: 280,
        lastStyleScore: 120
      });

      // recordCoherenceResult updates bestStyleScore when exceeded
      useGameStore.getState().recordCoherenceResult(1, 410, true);
      expect(useGameStore.getState().scores[1]).toMatchObject({
        coherentRun: true,
        bestStyleScore: 410,
        lastStyleScore: 410
      });
    });
  });

  describe('localStorage persistence', () => {
    it('persists store updates including locale to localStorage under key "qtmhro"', () => {
      useGameStore.getState().updateCurrentLevel(3);
      useGameStore.getState().recordScore(3, 12345);
      useGameStore.getState().toggleMute();
      useGameStore.getState().setHapticsEnabled(false);
      useGameStore.getState().setReducedEffects(true);
      useGameStore.getState().setGhostEnabled(false);
      useGameStore.getState().setLocale('fr');

      const raw = localStorage.getItem('qtmhro');
      expect(raw).toBeTruthy();

      const parsed = JSON.parse(raw as string);
      expect(parsed.state.currentLevel).toBe(3);
      expect(parsed.state.maxLevel).toBe(4);
      expect(parsed.state.isMuted).toBe(true);
      expect(parsed.state.hapticsEnabled).toBe(false);
      expect(parsed.state.reducedEffects).toBe(true);
      expect(parsed.state.ghostEnabled).toBe(false);
      expect(parsed.state.locale).toBe('fr');
      expect(parsed.state.scores[3]).toEqual({
        last: 12345,
        best: 12345,
        objectivesCount: 1
      });
    });

    it('migrates legacy Redux-persist format if present in localStorage', async () => {
      const legacyState = {
        game: JSON.stringify({ currentLevel: 2, maxLevel: 4 }),
        score: JSON.stringify({ 1: { last: 5000, best: 5000 } }),
        levels: null,
        isMuted: true
      };
      localStorage.setItem('qtmhro', JSON.stringify(legacyState));

      // Trigger rehydration
      await useGameStore.persist.rehydrate();

      const state = useGameStore.getState();
      expect(state.currentLevel).toBe(2);
      expect(state.maxLevel).toBe(4);
      expect(state.scores[1]).toEqual({ last: 5000, best: 5000 });
      expect(state.isMuted).toBe(true);
      expect(state.ghostMode).toBe('swarm');
      expect(state.ghostEnabled).toBe(true);
    });

    it('migrates v2 persisted ghostMode optimal to swarm while preserving off', async () => {
      localStorage.setItem(
        'qtmhro',
        JSON.stringify({
          state: {
            currentLevel: 3,
            maxLevel: 5,
            ghostMode: 'optimal',
            ghostEnabled: true
          },
          version: 2
        })
      );

      await useGameStore.persist.rehydrate();
      expect(useGameStore.getState().ghostMode).toBe('swarm');
      expect(useGameStore.getState().ghostEnabled).toBe(true);

      localStorage.setItem(
        'qtmhro',
        JSON.stringify({
          state: {
            currentLevel: 3,
            maxLevel: 5,
            ghostMode: 'off',
            ghostEnabled: false
          },
          version: 2
        })
      );

      await useGameStore.persist.rehydrate();
      expect(useGameStore.getState().ghostMode).toBe('off');
      expect(useGameStore.getState().ghostEnabled).toBe(false);
    });
  });

  describe('custom levels and editor actions', () => {
    it('sets custom levels via setLevels', () => {
      const mockLevels = {
        level1: { id: '1', platforms: [] }
      } as unknown as Record<string, LevelData>;
      useGameStore.getState().setLevels(mockLevels);
      expect(useGameStore.getState().customLevels).toEqual(mockLevels);
    });

    it('adds and deletes platforms in level editor', () => {
      const initialPlatforms = [{ x: 10, y: 10, width: 50, height: 10 }];
      const mockLevels = {
        level1: { id: '1', platforms: [...initialPlatforms], particles: [] }
      } as unknown as Record<string, LevelData>;
      useGameStore.getState().setLevels(mockLevels);

      // Add platform
      useGameStore.getState().addPlatform({ level: 1 });
      const currentLevel = useGameStore.getState().customLevels?.level1;
      expect(currentLevel?.platforms.length).toBe(2);

      // Delete platform
      useGameStore.getState().deletePlatform({ level: 1, n: 0 });
      expect(useGameStore.getState().customLevels?.level1.platforms.length).toBe(1);
    });

    it('adds and deletes particles in level editor', () => {
      const mockLevels = {
        level1: { id: '1', platforms: [], particles: [] }
      } as unknown as Record<string, LevelData>;
      useGameStore.getState().setLevels(mockLevels);

      // Add particle
      useGameStore.getState().addParticle({ level: 1 });
      expect(useGameStore.getState().customLevels?.level1.particles.length).toBe(1);

      // Delete particle
      useGameStore.getState().deleteParticle({ level: 1, n: 0 });
      expect(useGameStore.getState().customLevels?.level1.particles.length).toBe(0);
    });

    it('updates level fields via updateLevelField', () => {
      const mockLevels = {
        level1: {
          id: '1',
          width: 800,
          height: 600,
          hue: '#111',
          antiHue: '#222',
          player: { position: { x: 50, y: 50 } },
          door: { x: 100, y: 100 },
          platforms: [{ x: 10, y: 10, width: 50, height: 10 }],
          particles: [{ x: 20, y: 20, type: 'duplicate' }]
        }
      } as unknown as Record<string, LevelData>;
      useGameStore.getState().setLevels(mockLevels);

      // Update width and height
      useGameStore.getState().updateLevelField({ level: 1, type: 'width', value: 1200 });
      useGameStore.getState().updateLevelField({ level: 1, type: 'height', value: 900 });
      expect(useGameStore.getState().customLevels?.level1.width).toBe(1200);
      expect(useGameStore.getState().customLevels?.level1.height).toBe(900);

      // Update player
      useGameStore.getState().updateLevelField({ level: 1, type: 'player', prop: 'x', value: 75 });
      expect(useGameStore.getState().customLevels?.level1.player.position.x).toBe(75);

      // Update portal
      useGameStore.getState().updateLevelField({ level: 1, type: 'portal', prop: 'x', value: 250 });
      expect(useGameStore.getState().customLevels?.level1.door.x).toBe(250);

      // Update platform
      useGameStore
        .getState()
        .updateLevelField({ level: 1, type: 'platform', n: 0, prop: 'width', value: 80 });
      expect(useGameStore.getState().customLevels?.level1.platforms[0].width).toBe(80);

      // Update particle
      useGameStore
        .getState()
        .updateLevelField({ level: 1, type: 'particle', n: 0, prop: 'type', value: 'split' });
      expect(useGameStore.getState().customLevels?.level1.particles[0].type).toBe('split');
    });

    it('sets and clears sharedLevel via setSharedLevel', () => {
      const mockLevel = {
        id: 'shared-test',
        symbol: 'St',
        atom: 'Sharedium',
        width: 1000,
        height: 1000,
        hue: '#111111',
        antiHue: '#222222',
        player: { position: { x: 50, y: 50 } },
        door: { x: 900, y: 900 },
        platforms: [],
        particles: [],
        spikes: []
      };

      useGameStore.getState().setSharedLevel(mockLevel);
      expect(useGameStore.getState().sharedLevel).toEqual(mockLevel);

      useGameStore.getState().setSharedLevel(null);
      expect(useGameStore.getState().sharedLevel).toBeNull();
    });

    it('saves shared level into customLevels slot via saveSharedLevelToCustom', () => {
      const mockLevel = {
        id: 'shared-slot-test',
        symbol: 'Sl',
        atom: 'Slotium',
        width: 1200,
        height: 800,
        hue: '#333333',
        antiHue: '#444444',
        player: { position: { x: 60, y: 60 } },
        door: { x: 800, y: 800 },
        platforms: [],
        particles: [],
        spikes: []
      };

      useGameStore.getState().setSharedLevel(mockLevel);
      useGameStore.getState().saveSharedLevelToCustom(1);

      const store = useGameStore.getState();
      expect(store.customLevels?.level1.atom).toBe('Slotium');
      expect(store.customLevels?.level1.id).toBe('1');
      expect(store.currentLevel).toBe(1);
    });

    it('stores only the modified level in customLevels (differential storage < 15 KB)', () => {
      expect(useGameStore.getState().customLevels).toBeNull();

      useGameStore.getState().updateLevelField({ level: 1, type: 'width', value: 1450 });

      const customLevels = useGameStore.getState().customLevels;
      expect(customLevels).not.toBeNull();
      expect(Object.keys(customLevels ?? {})).toEqual(['level1']);
      expect(customLevels?.level1.width).toBe(1450);

      const serialized = window.localStorage.getItem('qtmhro') ?? '';
      expect(serialized.length).toBeLessThan(15 * 1024);

      expect(getEffectiveLevel(1)?.width).toBe(1450);
      expect(getEffectiveLevel(2)?.id).toBe('2');
    });

    it('restores a modified level to built-in original via resetCustomLevel', () => {
      const originalWidth = getEffectiveLevel(1)?.width;
      useGameStore.getState().updateLevelField({ level: 1, type: 'width', value: 1999 });
      expect(getEffectiveLevel('1')?.width).toBe(1999);

      useGameStore.getState().resetCustomLevel('1');
      expect(useGameStore.getState().customLevels).toBeNull();
      expect(getEffectiveLevel(1)?.width).toBe(originalWidth);
    });
  });

  describe('moleculeScores and recordMoleculeScore (Epic 03 Spec-02)', () => {
    it('records best time, isotope medal upgrades, ghost trajectory, and unlocks molecule', () => {
      useGameStore.getState().recordMoleculeScore('H2O', 14500, 'v1|0,10,20,0,i', {
        jumpCount: 6,
        medal: 'silver'
      });

      let state = useGameStore.getState();
      expect(state.unlockedMolecules).toContain('H2O');
      expect(state.moleculeScores.H2O).toEqual({
        last: 14500,
        best: 14500,
        ghostTrajectory: 'v1|0,10,20,0,i',
        bestJumps: 6,
        lastJumps: 6,
        medal: 'silver',
        objectivesCount: 1
      });

      // Faster run with gold medal updates best and upgrades medal
      useGameStore.getState().recordMoleculeScore('H2O', 11200, 'v1|0,15,25,0,r', {
        jumpCount: 4,
        medal: 'gold'
      });
      state = useGameStore.getState();
      expect(state.moleculeScores.H2O.best).toBe(11200);
      expect(state.moleculeScores.H2O.bestJumps).toBe(4);
      expect(state.moleculeScores.H2O.medal).toBe('gold');
      expect(state.moleculeScores.H2O.ghostTrajectory).toBe('v1|0,15,25,0,r');

      // Slower run with bronze medal preserves best time and gold medal
      useGameStore.getState().recordMoleculeScore('H2O', 16000, 'v1|0,1,1,0,i', {
        jumpCount: 8,
        medal: 'bronze'
      });
      state = useGameStore.getState();
      expect(state.moleculeScores.H2O.last).toBe(16000);
      expect(state.moleculeScores.H2O.best).toBe(11200);
      expect(state.moleculeScores.H2O.medal).toBe('gold');
      expect(state.moleculeScores.H2O.ghostTrajectory).toBe('v1|0,15,25,0,r');

      // resetGame clears moleculeScores and unlockedMolecules
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().moleculeScores).toEqual({});
      expect(useGameStore.getState().unlockedMolecules).toEqual([]);
    });
  });

  describe('Daily Isotope streak & history persistence', () => {
    it('tracks first day, same-day replay, consecutive days, month/year rollovers, and streak reset', () => {
      // Day 1: first completion
      useGameStore.getState().recordDailyScore('2026-05-30', 14000, 7, 'silver', 'v1|day1_a');
      let state = useGameStore.getState();
      expect(state.dailyStreak).toEqual({
        current: 1,
        longest: 1,
        lastCompletedDate: '2026-05-30'
      });
      expect(state.dailyHistory['2026-05-30']).toEqual({
        bestMs: 14000,
        bestJumps: 7,
        medal: 'silver',
        ghostTrajectory: 'v1|day1_a'
      });

      // Same day replayed faster with gold -> keeps streak at 1, upgrades best/medal/ghost
      useGameStore.getState().recordDailyScore('2026-05-30', 11500, 5, 'gold', 'v1|day1_best');
      state = useGameStore.getState();
      expect(state.dailyStreak.current).toBe(1);
      expect(state.dailyStreak.longest).toBe(1);
      expect(state.dailyHistory['2026-05-30']).toEqual({
        bestMs: 11500,
        bestJumps: 5,
        medal: 'gold',
        ghostTrajectory: 'v1|day1_best'
      });

      // Same day replayed slower with bronze -> keeps best time, best jumps, gold medal, best ghost
      useGameStore.getState().recordDailyScore('2026-05-30', 18000, 9, 'bronze', 'v1|day1_slow');
      state = useGameStore.getState();
      expect(state.dailyHistory['2026-05-30']).toEqual({
        bestMs: 11500,
        bestJumps: 5,
        medal: 'gold',
        ghostTrajectory: 'v1|day1_best'
      });

      // Consecutive day (May 31) -> streak increments to 2
      useGameStore.getState().recordDailyScore('2026-05-31', 12000, 6, 'bronze');
      state = useGameStore.getState();
      expect(state.dailyStreak).toEqual({
        current: 2,
        longest: 2,
        lastCompletedDate: '2026-05-31'
      });

      // Month rollover (May 31 -> June 1) -> streak increments to 3
      useGameStore.getState().recordDailyScore('2026-06-01', 13000, 6, 'silver');
      state = useGameStore.getState();
      expect(state.dailyStreak).toEqual({
        current: 3,
        longest: 3,
        lastCompletedDate: '2026-06-01'
      });

      // Skipped day (June 1 -> June 3) -> streak resets to 1, longest preserved at 3
      useGameStore.getState().recordDailyScore('2026-06-03', 10000, 4, 'gold');
      state = useGameStore.getState();
      expect(state.dailyStreak).toEqual({
        current: 1,
        longest: 3,
        lastCompletedDate: '2026-06-03'
      });

      // Year rollover (Dec 31 -> Jan 1)
      useGameStore.getState().recordDailyScore('2026-12-31', 10000, 5, 'gold');
      useGameStore.getState().recordDailyScore('2027-01-01', 9800, 4, 'gold');
      state = useGameStore.getState();
      expect(state.dailyStreak).toEqual({
        current: 2,
        longest: 3,
        lastCompletedDate: '2027-01-01'
      });

      // Past-date daily duel (e.g., 2026-12-25) updates dailyHistory without clobbering dailyStreak
      useGameStore.getState().recordDailyScore('2026-12-25', 8500, 3, 'gold', 'v1|past');
      state = useGameStore.getState();
      expect(state.dailyHistory['2026-12-25']).toEqual({
        bestMs: 8500,
        bestJumps: 3,
        medal: 'gold',
        ghostTrajectory: 'v1|past'
      });
      expect(state.dailyStreak).toEqual({
        current: 2,
        longest: 3,
        lastCompletedDate: '2027-01-01'
      });
    });
  });

  describe('Spec-02: Ghost Tennis Duel transient state (non-persisted)', () => {
    it('sets and clears activeDuel, lastRun, and pendingDuelShare without persisting them to localStorage', () => {
      const duel = {
        kind: 'campaign' as const,
        levelId: 5,
        challengerName: 'ALPHA',
        challengerTimeMs: 8420,
        challengerJumps: 4,
        ghostTrajectory: 'v1|0,80,910,0,i;500,200,-100,0,r'
      };
      const lastRun = {
        kind: 'campaign' as const,
        levelId: 5,
        elapsedMs: 8280,
        jumps: 3,
        ghostTrajectory: 'v1|0,80,910,0,i;400,220,-120,0,r'
      };

      useGameStore.getState().setActiveDuel(duel);
      useGameStore.getState().setLastRun(lastRun);
      useGameStore.getState().setPendingDuelShare({ duel, isRevenge: true });

      expect(useGameStore.getState().activeDuel).toEqual(duel);
      expect(useGameStore.getState().lastRun).toEqual(lastRun);
      expect(useGameStore.getState().pendingDuelShare).toEqual({ duel, isRevenge: true });

      // Trigger a persisted write and ensure transient duel fields are excluded from partialize
      useGameStore.getState().updateCurrentLevel(5);
      const persisted = JSON.parse(localStorage.getItem('qtmhro') || '{}');
      expect(persisted.state.activeDuel).toBeUndefined();
      expect(persisted.state.lastRun).toBeUndefined();
      expect(persisted.state.pendingDuelShare).toBeUndefined();

      // resetGame clears transient duel state
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().activeDuel).toBeNull();
      expect(useGameStore.getState().lastRun).toBeNull();
      expect(useGameStore.getState().pendingDuelShare).toBeNull();
    });

    it('defaults heroSkin to hazmat, rotates through all 13 skins, and persists to localStorage', () => {
      const expectedOrder = [
        'hazmat',
        'pico',
        'gameboy',
        'megabit',
        'astronaut',
        'cybercat',
        'samurai',
        'bot',
        'wizard',
        'ninja',
        'neo',
        'quantum',
        'classic'
      ] as const;
      useGameStore.setState({ heroSkin: 'hazmat' });
      expect(useGameStore.getState().heroSkin).toBe('hazmat');

      for (let i = 1; i <= expectedOrder.length; i++) {
        useGameStore.getState().toggleHeroSkin();
        expect(useGameStore.getState().heroSkin).toBe(expectedOrder[i % expectedOrder.length]);
      }

      useGameStore.getState().setHeroSkin('cybercat');
      expect(useGameStore.getState().heroSkin).toBe('cybercat');

      const persistedExplicit = JSON.parse(localStorage.getItem('qtmhro') || '{}');
      expect(persistedExplicit.state.heroSkin).toBe('cybercat');
    });
  });

  describe('Spec-04: 3 Objectives & cumulative Quantum Challenge persistence', () => {
    it('accumulates Gold medal and Quantum Challenge across separate runs without overwriting best time or gold medal', () => {
      // Run 1: Fast gold run, but challenge NOT cleared
      useGameStore.getState().recordScore(1, 8000, 'v1|gold_run', {
        jumpCount: 4,
        medal: 'gold',
        challengeCleared: false
      });

      expect(useGameStore.getState().scores[1]).toMatchObject({
        best: 8000,
        last: 8000,
        medal: 'gold',
        ghostTrajectory: 'v1|gold_run',
        objectivesCount: 2
      });
      expect(useGameStore.getState().scores[1].challengeCleared).toBeUndefined();

      // Run 2: Slower bronze run that clears the Quantum Challenge
      useGameStore.getState().recordScore(1, 16500, 'v1|slow_challenge', {
        jumpCount: 0,
        medal: 'bronze',
        challengeCleared: true
      });

      expect(useGameStore.getState().scores[1]).toMatchObject({
        best: 8000,
        last: 16500,
        medal: 'gold',
        ghostTrajectory: 'v1|gold_run',
        challengeCleared: true,
        objectivesCount: 3
      });

      // Run 3: Subsequent run with challengeCleared: false must NEVER regress challengeCleared or objectivesCount
      useGameStore.getState().recordScore(1, 12000, 'v1|later_run', {
        jumpCount: 6,
        medal: 'silver',
        challengeCleared: false
      });

      expect(useGameStore.getState().scores[1]).toMatchObject({
        best: 8000,
        last: 12000,
        medal: 'gold',
        challengeCleared: true,
        objectivesCount: 3
      });
    });

    it('remains backwards-compatible with legacy persisted saves missing challengeCleared and objectivesCount', async () => {
      localStorage.setItem(
        'qtmhro',
        JSON.stringify({
          state: {
            currentLevel: 2,
            maxLevel: 3,
            scores: {
              1: { best: 9500, last: 9500, medal: 'gold' }
            }
          },
          version: 0
        })
      );

      await useGameStore.persist.rehydrate();
      expect(useGameStore.getState().scores[1]).toEqual({
        best: 9500,
        last: 9500,
        medal: 'gold'
      });

      // Recording a new slower run with challengeCleared upgrades the legacy score cleanly
      useGameStore.getState().recordScore(1, 14000, undefined, {
        medal: 'bronze',
        challengeCleared: true
      });

      expect(useGameStore.getState().scores[1]).toMatchObject({
        best: 9500,
        last: 14000,
        medal: 'gold',
        challengeCleared: true,
        objectivesCount: 3
      });
    });
  });
});
