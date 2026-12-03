export type ContextualQuantumAction = 'rewind' | 'observe' | 'condense' | 'clone_switch' | 'none';

export interface QuantumActionContextInput {
  levelData?: {
    timeLoop?: unknown;
    observerBeams?: unknown[];
  } | null;
  hasWavefunctionMechanics?: boolean | (() => boolean);
  superposedPlatforms?: unknown[];
  superposedSpikes?: unknown[];
  hasCondenseAbility?: boolean;
  heroes?: Array<{ active?: boolean; fusionStack?: number }>;
  isEntangled?: boolean;
  isSuperQuanta?: boolean;
}

export const QUANTUM_ACTION_GLYPHS: Record<ContextualQuantumAction, string> = {
  rewind: '⟲',
  observe: '◉',
  condense: '◈',
  clone_switch: '⇄',
  none: ''
};

/**
 * Pure resolver for the unified 1-button contextual quantum action (Spec-01 §3.1).
 * Priority order:
 * 1. `levelData.timeLoop` present -> `'rewind'` (`⟲`)
 * 2. `hasWavefunctionMechanics()` -> `'observe'` (`◉`)
 * 3. `hasCondenseAbility` -> `'condense'` (`◈`)
 * 4. `(heroes.length > 1 && !isEntangled)` or `isSuperQuanta` -> `'clone_switch'` (`⇄`)
 * 5. Otherwise -> `'none'` (button hidden)
 */
export function resolveContextualQuantumAction(
  ctx: QuantumActionContextInput
): ContextualQuantumAction {
  if (ctx.levelData?.timeLoop) {
    return 'rewind';
  }

  const hasWavefunction =
    typeof ctx.hasWavefunctionMechanics === 'function'
      ? ctx.hasWavefunctionMechanics()
      : Boolean(
          ctx.hasWavefunctionMechanics ||
            (ctx.superposedPlatforms && ctx.superposedPlatforms.length > 0) ||
            (ctx.superposedSpikes && ctx.superposedSpikes.length > 0) ||
            (ctx.levelData?.observerBeams && ctx.levelData.observerBeams.length > 0)
        );
  if (hasWavefunction) {
    return 'observe';
  }

  if (ctx.hasCondenseAbility) {
    return 'condense';
  }

  const heroCount = ctx.heroes?.length ?? 0;
  const isSuperQuanta = Boolean(
    ctx.isSuperQuanta || ctx.heroes?.some((h) => h.active !== false && (h.fusionStack ?? 1) >= 2)
  );
  if ((heroCount > 1 && !ctx.isEntangled) || isSuperQuanta) {
    return 'clone_switch';
  }

  return 'none';
}
