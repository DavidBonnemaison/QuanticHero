import { describe, expect, it, vi } from 'vitest';
import {
  ALL_PARTICLE_TYPES,
  PARTICLE_TEXTURE_KEYS,
  PARTICLE_VISUAL_SPECS,
  PORTAL_TEXTURE_KEY,
  SPIKE_TEXTURE_KEY,
  drawPortalSingularity,
  generateProceduralTextures
} from './ProceduralTextures';
import {
  BUMPER_FACE,
  DANGER_EDGE,
  DANGER_FACE,
  DANGER_SHADOW,
  INK_PRIMARY_HEX,
  IVORY_CARD_HEX,
  PLUM_BETA_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  WALL_KICK_FACE
} from './systems/MaquetteRenderer';

function makeMockGraphics() {
  return {
    clear: vi.fn(),
    fillStyle: vi.fn(),
    lineStyle: vi.fn(),
    fillCircle: vi.fn(),
    strokeCircle: vi.fn(),
    fillRect: vi.fn(),
    fillTriangle: vi.fn(),
    strokeTriangle: vi.fn(),
    lineBetween: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    strokePath: vi.fn(),
    fillPath: vi.fn(),
    closePath: vi.fn(),
    generateTexture: vi.fn(),
    destroy: vi.fn()
  };
}

describe('ProceduralTextures', () => {
  it('registers portal, spike, and all 8 particle glyph textures at startup without dark #050814/#000000 discs or neon spikes', () => {
    const existing = new Set<string>();
    const createdGraphics: ReturnType<typeof makeMockGraphics>[] = [];

    const mockScene = {
      textures: {
        exists: vi.fn((key: string) => existing.has(key))
      },
      make: {
        graphics: vi.fn(() => {
          const g = makeMockGraphics();
          g.generateTexture.mockImplementation((key: string) => {
            existing.add(key);
          });
          createdGraphics.push(g);
          return g;
        })
      }
    } as unknown as Phaser.Scene;

    const registered = generateProceduralTextures(mockScene);

    expect(registered).toContain(PORTAL_TEXTURE_KEY);
    expect(registered).toContain(SPIKE_TEXTURE_KEY);
    expect(registered).toHaveLength(2 + ALL_PARTICLE_TYPES.length);

    for (const type of ALL_PARTICLE_TYPES) {
      expect(existing.has(PARTICLE_TEXTURE_KEYS[type])).toBe(true);
    }

    expect(createdGraphics).toHaveLength(10);
    for (const g of createdGraphics) {
      expect(g.destroy).toHaveBeenCalledTimes(1);
      expect(g.fillStyle).not.toHaveBeenCalledWith(0x050814, expect.anything());
      expect(g.fillStyle).not.toHaveBeenCalledWith(0x000000, expect.anything());
      expect(g.fillStyle).not.toHaveBeenCalledWith(0x070d1f, expect.anything());
    }

    // Portal uses slate #2F3A4D, cyan #52C4D6, matte core #1F2733
    const portalG = createdGraphics[0];
    expect(portalG.lineStyle).toHaveBeenCalledWith(5, SLATE_DARK_HEX, 0.94);
    expect(portalG.lineStyle).toHaveBeenCalledWith(2.8, WALL_KICK_FACE, 0.94);
    expect(portalG.fillStyle).toHaveBeenCalledWith(INK_PRIMARY_HEX, 0.96);

    // Spike uses 2-facet terracotta pyramids (#E26A50 / #9E3520) on neutral shadow (no pink/yellow plasma)
    const spikeG = createdGraphics[1];
    expect(spikeG.fillStyle).toHaveBeenCalledWith(DANGER_EDGE, 1);
    expect(spikeG.fillStyle).toHaveBeenCalledWith(DANGER_SHADOW, 1);
    expect(spikeG.fillStyle).not.toHaveBeenCalledWith(0xff2a55, expect.anything());
    expect(spikeG.fillStyle).not.toHaveBeenCalledWith(DANGER_FACE, expect.anything());

    // Particle pucks use crisp white face, dark-ink rim & soft rgba(38,42,54,0.24) offset shadow
    for (const particleG of createdGraphics.slice(2)) {
      expect(particleG.fillStyle).toHaveBeenCalledWith(0xffffff, 1);
      expect(particleG.fillStyle).toHaveBeenCalledWith(SHADOW_TINT, 0.24);
    }

    // Calling again is idempotent and does not regenerate existing textures
    generateProceduralTextures(mockScene);
    expect(createdGraphics).toHaveLength(10);
  });

  it('guarantees all 8 particle types have unique shapes, calibrated colors, and preserved colorblind symbols', () => {
    expect(ALL_PARTICLE_TYPES).toHaveLength(8);

    const shapeIds = new Set(ALL_PARTICLE_TYPES.map((t) => PARTICLE_VISUAL_SPECS[t].shapeId));
    const textureKeys = new Set(ALL_PARTICLE_TYPES.map((t) => PARTICLE_VISUAL_SPECS[t].textureKey));
    const symbols = new Set(ALL_PARTICLE_TYPES.map((t) => PARTICLE_VISUAL_SPECS[t].symbol));

    expect(shapeIds.size).toBe(8);
    expect(textureKeys.size).toBe(8);
    expect(symbols.size).toBe(8);

    expect(PARTICLE_VISUAL_SPECS.duplicate.colorHex).toBe('#2B9EB3');
    expect(PARTICLE_VISUAL_SPECS.duplicate.symbol).toBe('◎');
    expect(PARTICLE_VISUAL_SPECS.speed.colorHex).toBe('#C86D2D');
    expect(PARTICLE_VISUAL_SPECS.speed.symbol).toBe('>>');
    expect(PARTICLE_VISUAL_SPECS.lowGravity.colorHex).toBe('#2E8B6E');
    expect(PARTICLE_VISUAL_SPECS.lowGravity.symbol).toBe('↑');
    expect(PARTICLE_VISUAL_SPECS.antiGravity.colorHex).toBe('#2B7A9B');
    expect(PARTICLE_VISUAL_SPECS.antiGravity.symbol).toBe('↓');
    expect(PARTICLE_VISUAL_SPECS.tunnel.colorHex).toBe('#C28B22');
    expect(PARTICLE_VISUAL_SPECS.tunnel.symbol).toBe('~|~');
    expect(PARTICLE_VISUAL_SPECS.pauli.colorHex).toBe('#B86B28');
    expect(PARTICLE_VISUAL_SPECS.pauli.symbol).toBe('↑↓');
    expect(PARTICLE_VISUAL_SPECS.timeDilation.colorHex).toBe('#5D5499');
    expect(PARTICLE_VISUAL_SPECS.timeDilation.symbol).toBe('⌛');
    expect(PARTICLE_VISUAL_SPECS.condense.colorHex).toBe('#2A8F88');
    expect(PARTICLE_VISUAL_SPECS.condense.symbol).toBe('◇');
  });

  it('renders locked, unlocked, beta plum, and FX:LO portal singularity states without #050814 black discs', () => {
    const gUnlockedHi = makeMockGraphics();
    drawPortalSingularity(gUnlockedHi as unknown as Phaser.GameObjects.Graphics, 400, 300, 1200, {
      primaryColor: WALL_KICK_FACE,
      accentColor: 0xe0f2fe,
      isLocked: false,
      reducedEffects: false
    });

    const gUnlockedLo = makeMockGraphics();
    drawPortalSingularity(gUnlockedLo as unknown as Phaser.GameObjects.Graphics, 400, 300, 1200, {
      primaryColor: WALL_KICK_FACE,
      accentColor: 0xe0f2fe,
      isLocked: false,
      reducedEffects: true
    });

    const gLocked = makeMockGraphics();
    drawPortalSingularity(gLocked as unknown as Phaser.GameObjects.Graphics, 400, 300, 1200, {
      primaryColor: WALL_KICK_FACE,
      accentColor: 0xe0f2fe,
      isLocked: true,
      reducedEffects: false
    });

    const gBeta = makeMockGraphics();
    drawPortalSingularity(gBeta as unknown as Phaser.GameObjects.Graphics, 400, 300, 1200, {
      primaryColor: PLUM_BETA_HEX,
      accentColor: 0xfce7f3,
      isLocked: false,
      reducedEffects: false,
      isBeta: true
    });

    // Unlocked portal has recessed cavity, #2F3A4D outer 2.5px ring, #52C4D6 inner 2px ring, and matte #1F2733 core
    expect(gUnlockedHi.lineStyle).toHaveBeenCalledWith(2.5, SLATE_DARK_HEX, 0.98);
    expect(gUnlockedHi.lineStyle).toHaveBeenCalledWith(2, WALL_KICK_FACE, 0.92);
    expect(gUnlockedHi.fillStyle).toHaveBeenCalledWith(INK_PRIMARY_HEX, 0.96);
    expect(gUnlockedHi.fillCircle).toHaveBeenCalledWith(400, 300, expect.closeTo(6, 0));
    expect(gUnlockedHi.fillStyle).not.toHaveBeenCalledWith(0x050814, expect.anything());
    expect(gUnlockedHi.lineBetween).not.toHaveBeenCalled();

    // Locked portal draws ochre #D9A13B containment ring & X-bars
    expect(gLocked.lineStyle).toHaveBeenCalledWith(2, BUMPER_FACE, 0.92);
    expect(gLocked.lineBetween).toHaveBeenCalledTimes(2);

    // Beta portal uses plum #7E4E88 accent
    expect(gBeta.lineStyle).toHaveBeenCalledWith(2, PLUM_BETA_HEX, 0.92);

    // FX:LO skips outer shadow & inner counter-rotating arc for 60 FPS mobile budget
    expect(gUnlockedLo.arc.mock.calls.length).toBeLessThan(gUnlockedHi.arc.mock.calls.length);
  });
});
