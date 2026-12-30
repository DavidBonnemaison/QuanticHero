import { describe, expect, it } from 'vitest';
import { PHYSICS } from '../physics/constants';
import { shouldBreakCrackedPlatform } from '../physics/entanglementTether';
import type { Platform } from '../types';
import { QUANTUM_ACTION_GLYPHS, resolveContextualQuantumAction } from './contextualQuantumAction';
import {
  checkVerticalDiveTunnel,
  findReachedCheckpointIndex,
  shouldTogglePhaseOnEvent
} from './quantumMechanics';

describe('Spec-01: Contextual Quantum Action & Twist Primitives', () => {
  describe('resolveContextualQuantumAction (all 5 outputs + priority)', () => {
    it('returns "rewind" (⟲) when levelData.timeLoop is present', () => {
      const action = resolveContextualQuantumAction({
        levelData: { timeLoop: { cycleMs: 6000, maxEchoes: 2 } },
        hasWavefunctionMechanics: true,
        hasCondenseAbility: true,
        heroes: [{ active: true }, { active: true }],
        isEntangled: false
      });
      expect(action).toBe('rewind');
      expect(QUANTUM_ACTION_GLYPHS[action]).toBe('⟲');
    });

    it('does NOT return "observe" (◉) after superposition retirement (#13)', () => {
      const action = resolveContextualQuantumAction({
        levelData: { observerBeams: [{ x: 100, y: 100 }] },
        hasWavefunctionMechanics: () => true,
        hasCondenseAbility: true,
        heroes: [{ active: true }, { active: true }],
        isEntangled: false
      });
      expect(action).toBe('condense');
      expect(QUANTUM_ACTION_GLYPHS[action]).toBe('◈');
    });

    it('returns "condense" (◈) when hasCondenseAbility is true', () => {
      const action = resolveContextualQuantumAction({
        levelData: {},
        hasWavefunctionMechanics: false,
        hasCondenseAbility: true,
        heroes: [{ active: true }, { active: true }],
        isEntangled: false
      });
      expect(action).toBe('condense');
      expect(QUANTUM_ACTION_GLYPHS[action]).toBe('◈');
    });

    it('returns "clone_switch" (⇄) when multiple non-entangled heroes exist or Super-Quanta is active', () => {
      const multiClone = resolveContextualQuantumAction({
        levelData: {},
        hasWavefunctionMechanics: false,
        hasCondenseAbility: false,
        heroes: [{ active: true }, { active: true }],
        isEntangled: false
      });
      expect(multiClone).toBe('clone_switch');
      expect(QUANTUM_ACTION_GLYPHS[multiClone]).toBe('⇄');

      const superQuanta = resolveContextualQuantumAction({
        levelData: {},
        hasWavefunctionMechanics: false,
        hasCondenseAbility: false,
        heroes: [{ active: true, fusionStack: 2 }],
        isEntangled: false
      });
      expect(superQuanta).toBe('clone_switch');

      const superQuantaFlag = resolveContextualQuantumAction({
        isSuperQuanta: true
      });
      expect(superQuantaFlag).toBe('clone_switch');
    });

    it('returns "none" (empty glyph) when no contextual action applies (including entangled twins)', () => {
      expect(resolveContextualQuantumAction({})).toBe('none');
      expect(
        resolveContextualQuantumAction({
          heroes: [{ active: true }, { active: true }],
          isEntangled: true
        })
      ).toBe('none');
      expect(QUANTUM_ACTION_GLYPHS.none).toBe('');
    });

    it('resolves a discreet secondary satellite only when two distinct active mechanics coexist', async () => {
      const { resolveQuantumActions } = await import('./contextualQuantumAction');
      expect(resolveQuantumActions({ hasCondenseAbility: true })).toEqual({
        primary: 'condense',
        secondary: null
      });
      expect(
        resolveQuantumActions({
          levelData: { timeLoop: { cycleMs: 6000, maxEchoes: 2 } },
          hasWavefunctionMechanics: true
        })
      ).toEqual({
        primary: 'rewind',
        secondary: null
      });
      expect(
        resolveQuantumActions({
          hasCondenseAbility: true,
          heroes: [{ active: true }, { active: true }],
          isEntangled: false
        })
      ).toEqual({
        primary: 'condense',
        secondary: 'clone_switch'
      });
    });
  });

  describe('phaseTrigger: jump | wall | dive', () => {
    it('defaults to "jump" when undefined', () => {
      expect(shouldTogglePhaseOnEvent(undefined, 'jump')).toBe(true);
      expect(shouldTogglePhaseOnEvent(undefined, 'wall')).toBe(false);
      expect(shouldTogglePhaseOnEvent(undefined, 'dive')).toBe(false);
    });

    it('matches only "wall" when phaseTrigger is "wall"', () => {
      expect(shouldTogglePhaseOnEvent('wall', 'wall')).toBe(true);
      expect(shouldTogglePhaseOnEvent('wall', 'jump')).toBe(false);
      expect(shouldTogglePhaseOnEvent('wall', 'dive')).toBe(false);
    });

    it('matches only "dive" when phaseTrigger is "dive"', () => {
      expect(shouldTogglePhaseOnEvent('dive', 'dive')).toBe(true);
      expect(shouldTogglePhaseOnEvent('dive', 'jump')).toBe(false);
      expect(shouldTogglePhaseOnEvent('dive', 'wall')).toBe(false);
    });
  });

  describe('checkVerticalDiveTunnel (height <= 40 px & vy * upsideDown >= 0.85 * DIVE_VY)', () => {
    const thinPlat: Platform = { x: 100, y: 300, width: 160, height: 30 };
    const thickPlat: Platform = { x: 100, y: 300, width: 160, height: 60 };

    it('allows vertical tunneling downward through thin platform when diving fast enough', () => {
      const res = checkVerticalDiveTunnel(180, 270, 32, 40, PHYSICS.DIVE_VY * 0.9, 1, thinPlat);
      expect(res).not.toBeNull();
      expect(res?.canTunnel).toBe(true);
      expect(res?.exitY).toBe(330 + 20 + 4);
    });

    it('rejects vertical tunneling when velocity is below 85% of DIVE_VY', () => {
      const res = checkVerticalDiveTunnel(180, 270, 32, 40, PHYSICS.DIVE_VY * 0.5, 1, thinPlat);
      expect(res).toBeNull();
    });

    it('blocks vertical tunneling through thick platforms (height > 40 px)', () => {
      const res = checkVerticalDiveTunnel(180, 270, 32, 40, PHYSICS.DIVE_VY, 1, thickPlat);
      expect(res).not.toBeNull();
      expect(res?.canTunnel).toBe(false);
    });

    it('supports inverted gravity (upsideDown = -1) diving upward through thin ceiling', () => {
      const res = checkVerticalDiveTunnel(180, 352, 32, 40, -PHYSICS.DIVE_VY, -1, thinPlat);
      expect(res).not.toBeNull();
      expect(res?.canTunnel).toBe(true);
      expect(res?.exitY).toBe(300 - 20 - 4);
    });
  });

  describe('crackedMinVy threshold', () => {
    it('shatters only when impact speed meets or exceeds crackedMinVy', () => {
      expect(shouldBreakCrackedPlatform(1, true, false, 450, 700)).toBe(false);
      expect(shouldBreakCrackedPlatform(1, true, true, 699, 700)).toBe(false);
      expect(shouldBreakCrackedPlatform(1, true, false, 700, 700)).toBe(true);
      expect(shouldBreakCrackedPlatform(1, true, false, -760, 700)).toBe(true);
    });

    it('preserves legacy Super-Quanta behavior when crackedMinVy is undefined', () => {
      expect(shouldBreakCrackedPlatform(1, true, true)).toBe(false);
      expect(shouldBreakCrackedPlatform(2, true, false)).toBe(true);
    });
  });

  describe('findReachedCheckpointIndex', () => {
    const checkpoints = [
      { x: 200, y: 1200 },
      { x: 250, y: 600 }
    ];

    it('advances monotonically when hero crosses a checkpoint radius', () => {
      expect(findReachedCheckpointIndex(0, 0, checkpoints, -1)).toBe(-1);
      expect(findReachedCheckpointIndex(210, 1210, checkpoints, -1)).toBe(0);
      // Never regresses to an earlier checkpoint
      expect(findReachedCheckpointIndex(210, 1210, checkpoints, 1)).toBe(1);
      // Advances to checkpoint 1
      expect(findReachedCheckpointIndex(255, 605, checkpoints, 0)).toBe(1);
    });
  });
});
