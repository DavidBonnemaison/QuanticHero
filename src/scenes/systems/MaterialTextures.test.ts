import { describe, expect, it, vi } from 'vitest';
import type { ChemicalFamily } from '../../data/spectroscopy';
import {
  FAMILY_SURFACE_DESCRIPTORS,
  applyChemicalFamilyTexture,
  applyPaperGrain,
  createMaterialRng,
  hashMaterialFamily
} from './MaterialTextures';

function makeMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '' as string | CanvasPattern,
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1
  } as unknown as CanvasRenderingContext2D;
}

describe('MaterialTextures', () => {
  it('produces deterministic seeded values from createMaterialRng', () => {
    const a = createMaterialRng(42);
    const b = createMaterialRng(42);
    const c = createMaterialRng(99);
    const seqA = [a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b()];
    const seqC = [c(), c(), c(), c()];
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('defines distinct material descriptors for all 7 chemical families', () => {
    const families = Object.keys(FAMILY_SURFACE_DESCRIPTORS) as ChemicalFamily[];
    expect(families).toHaveLength(7);
    const kinds = new Set(families.map((f) => FAMILY_SURFACE_DESCRIPTORS[f].patternKind));
    expect(kinds.size).toBe(7);
    const hashes = new Set(families.map((f) => hashMaterialFamily(f)));
    expect(hashes.size).toBe(7);
    expect(hashMaterialFamily('noble_gas')).not.toBe(hashMaterialFamily('metalloid'));
  });

  it('applies subtle paper grain safely on minimal canvas contexts', () => {
    const ctx = makeMockCtx();
    expect(() => applyPaperGrain(ctx, 0, 0, 120, 48, 0.35)).not.toThrow();
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('renders every chemical family surface micro-texture without throwing', () => {
    const families = Object.keys(FAMILY_SURFACE_DESCRIPTORS) as ChemicalFamily[];
    for (const family of families) {
      const ctx = makeMockCtx();
      expect(() => applyChemicalFamilyTexture(ctx, 10, 10, 160, 40, family)).not.toThrow();
      expect(ctx.fillRect).toHaveBeenCalled();
    }
  });
});
