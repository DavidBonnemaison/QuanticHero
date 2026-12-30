import { describe, expect, it, vi } from 'vitest';
import { getCosmicAct, getNarrativeForLevel } from './data/cosmicNarrative';
import {
  ELEMENT_NAMES_FR,
  getKishotenketsuBeat,
  getKishotenketsuGlyph,
  getLocalizedElementName,
  getQuartetPosition
} from './data/elementNamesFr';
import { WallFrescoRenderer } from './scenes/systems/WallFrescoRenderer';
import type { LevelData } from './types';

describe('PR #11 — Les 31 Quatuors Kishōtenketsu Incarnés', () => {
  it('provides French names for all 118 IUPAC elements Z=1..118', () => {
    for (let z = 1; z <= 118; z++) {
      expect(ELEMENT_NAMES_FR[z], `missing FR name for Z=${z}`).toBeTruthy();
    }
    expect(getLocalizedElementName(1, 'Hydrogen', 'fr')).toBe('Hydrogène');
    expect(getLocalizedElementName(26, 'Iron', 'fr')).toBe('Fer');
    expect(getLocalizedElementName(79, 'Gold', 'fr')).toBe('Or');
    expect(getLocalizedElementName(1, 'Hydrogen', 'en')).toBe('Hydrogen');
  });

  it('maps Kishōtenketsu beats and quartet positions cleanly across Z=1..118', () => {
    expect(getKishotenketsuBeat(1)).toBe('Ki');
    expect(getKishotenketsuBeat(2)).toBe('Shō');
    expect(getKishotenketsuBeat(3)).toBe('Ten');
    expect(getKishotenketsuBeat(4)).toBe('Ketsu');
    expect(getQuartetPosition(1)).toBe('start');
    expect(getQuartetPosition(2)).toBe('mid');
    expect(getQuartetPosition(4)).toBe('end');
    expect(getQuartetPosition(118)).toBe('end');
    expect(getKishotenketsuGlyph('Ten')).toBe('転 Ten');
  });

  it('returns localized French narratives and cosmic acts when locale is fr', () => {
    const actFr = getCosmicAct(2, 'fr');
    expect(actFr.title).toContain('Forge Stellaire');
    const lines = getNarrativeForLevel(26, 'fr');
    expect(lines[0]).toContain('Fer');
    expect(lines[0]).toContain('Z=26');
  });

  it('attaches WallFrescoRenderer only on Ki introduction rooms and destroys cleanly', () => {
    const gfx = {
      setDepth: vi.fn(),
      clear: vi.fn(),
      lineStyle: vi.fn(),
      strokeRect: vi.fn(),
      strokeCircle: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      strokePath: vi.fn(),
      fillStyle: vi.fn(),
      fillCircle: vi.fn(),
      destroy: vi.fn()
    };
    const scene = { add: { graphics: vi.fn(() => gfx) } } as never;
    const fresco = new WallFrescoRenderer();

    const kiLevel = {
      id: '1',
      player: { position: { x: 100, y: 500 } },
      platforms: [],
      particles: []
    } as unknown as LevelData;
    expect(fresco.attach(scene, kiLevel)).toBe(true);
    expect(fresco.getMotif()).toBe('jump');
    fresco.update(500);
    fresco.destroy();
    expect(gfx.destroy).toHaveBeenCalledTimes(1);

    const shoLevel = { ...kiLevel, id: '2' };
    expect(fresco.attach(scene, shoLevel)).toBe(false);
  });
});
