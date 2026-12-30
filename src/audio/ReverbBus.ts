import type { ChemicalFamily } from '../data/spectroscopy';

export interface FamilyRoomReverbSpec {
  decaySec: number;
  lpfHz: number;
  wetSend: number;
  bgmSend: number;
}

export const FAMILY_ROOM_REVERB_SPECS: Record<ChemicalFamily, FamilyRoomReverbSpec> = {
  noble_gas: { decaySec: 0.62, lpfHz: 3400, wetSend: 0.22, bgmSend: 0.11 },
  alkali_alkaline_earth: { decaySec: 0.36, lpfHz: 2200, wetSend: 0.15, bgmSend: 0.07 },
  transition_metal: { decaySec: 0.48, lpfHz: 3100, wetSend: 0.18, bgmSend: 0.09 },
  nonmetal_halogen: { decaySec: 0.3, lpfHz: 3800, wetSend: 0.14, bgmSend: 0.06 },
  lanthanide_actinide: { decaySec: 0.72, lpfHz: 1900, wetSend: 0.24, bgmSend: 0.12 },
  metalloid: { decaySec: 0.28, lpfHz: 2900, wetSend: 0.13, bgmSend: 0.06 },
  post_transition: { decaySec: 0.44, lpfHz: 2400, wetSend: 0.17, bgmSend: 0.08 }
};

export function getFamilyRoomReverbSpec(family: ChemicalFamily): FamilyRoomReverbSpec {
  return FAMILY_ROOM_REVERB_SPECS[family] ?? FAMILY_ROOM_REVERB_SPECS.nonmetal_halogen;
}

/**
 * Shared procedural stereo room convolution reverb bus:
 * - Caches one IR buffer per ChemicalFamily (7 max)
 * - Routes BGM reverb send POST-FILTER so pause/submersion muffling affects wet tails too
 * - Automatically bypasses wet sends (gain -> 0) when muted or reducedEffects is active
 */
export class ReverbBus {
  private reverbNode: ConvolverNode | null = null;
  private sfxSendGain: GainNode | null = null;
  private bgmSendGain: GainNode | null = null;
  private irCache = new Map<ChemicalFamily, AudioBuffer>();
  private bypassed = false;
  private currentFamily: ChemicalFamily = 'nonmetal_halogen';

  public setup(
    ctx: AudioContext,
    masterGain: GainNode,
    sfxGain: GainNode,
    family: ChemicalFamily,
    bypassed = false
  ): void {
    this.currentFamily = family;
    this.bypassed = bypassed;
    this.reverbNode = null;
    this.sfxSendGain = null;
    this.bgmSendGain = null;

    if (typeof ctx.createConvolver !== 'function' || typeof ctx.createBuffer !== 'function') {
      return;
    }
    try {
      const spec = getFamilyRoomReverbSpec(family);
      const ir = this.getOrCreateBuffer(ctx, family);
      const node = ctx.createConvolver();
      if (ir) {
        node.buffer = ir;
      }
      const send = ctx.createGain();
      send.gain.setValueAtTime(bypassed ? 0 : spec.wetSend, ctx.currentTime);
      sfxGain.connect(send);
      send.connect(node);
      node.connect(masterGain);
      this.reverbNode = node;
      this.sfxSendGain = send;
    } catch {
      this.reverbNode = null;
      this.sfxSendGain = null;
    }
  }

  public attachBgmPostFilterSource(
    ctx: AudioContext,
    postFilterNode: AudioNode,
    family: ChemicalFamily
  ): void {
    if (!this.reverbNode) {
      this.bgmSendGain = null;
      return;
    }
    try {
      if (this.bgmSendGain) {
        this.bgmSendGain.disconnect?.();
      }
      const spec = getFamilyRoomReverbSpec(family);
      const send = ctx.createGain();
      send.gain.setValueAtTime(this.bypassed ? 0 : spec.bgmSend, ctx.currentTime);
      postFilterNode.connect(send);
      send.connect(this.reverbNode);
      this.bgmSendGain = send;
    } catch {
      this.bgmSendGain = null;
    }
  }

  public getSfxSendGain(): GainNode | null {
    return this.sfxSendGain;
  }

  public getBgmSendGain(): GainNode | null {
    return this.bgmSendGain;
  }

  public getReverbNode(): ConvolverNode | null {
    return this.reverbNode;
  }

  public isBypassed(): boolean {
    return this.bypassed;
  }

  public setBypassed(ctx: AudioContext | null, bypassed: boolean): void {
    this.bypassed = bypassed;
    if (!ctx) return;
    const spec = getFamilyRoomReverbSpec(this.currentFamily);
    const now = ctx.currentTime;
    try {
      this.sfxSendGain?.gain.cancelScheduledValues?.(now);
      this.sfxSendGain?.gain.setTargetAtTime?.(bypassed ? 0 : spec.wetSend, now, 0.04);
      this.bgmSendGain?.gain.cancelScheduledValues?.(now);
      this.bgmSendGain?.gain.setTargetAtTime?.(bypassed ? 0 : spec.bgmSend, now, 0.04);
    } catch {
      // safe fallback
    }
  }

  public applyFamily(ctx: AudioContext | null, family: ChemicalFamily): void {
    this.currentFamily = family;
    if (!ctx || !this.reverbNode) return;
    const spec = getFamilyRoomReverbSpec(family);
    const ir = this.getOrCreateBuffer(ctx, family);
    if (ir && this.reverbNode.buffer !== ir) {
      this.reverbNode.buffer = ir;
    }
    const now = ctx.currentTime;
    try {
      this.sfxSendGain?.gain.cancelScheduledValues?.(now);
      this.sfxSendGain?.gain.setTargetAtTime?.(this.bypassed ? 0 : spec.wetSend, now, 0.08);
      this.bgmSendGain?.gain.cancelScheduledValues?.(now);
      this.bgmSendGain?.gain.setTargetAtTime?.(this.bypassed ? 0 : spec.bgmSend, now, 0.08);
    } catch {
      // safe fallback
    }
  }

  public getOrCreateBuffer(ctx: AudioContext, family: ChemicalFamily): AudioBuffer | null {
    const cached = this.irCache.get(family);
    if (cached) return cached;
    if (typeof ctx.createBuffer !== 'function') return null;
    try {
      const spec = getFamilyRoomReverbSpec(family);
      const sr = ctx.sampleRate || 44100;
      const irLen = Math.max(128, Math.floor(sr * spec.decaySec));
      const ir = ctx.createBuffer(2, irLen, sr);
      const lpfAlpha = Math.min(0.95, Math.max(0.08, (2 * Math.PI * spec.lpfHz) / sr));
      let seed = 0x51a7c3 + family.length * 997;
      const nextRand = () => {
        seed = (seed * 1664525 + 1013904223) | 0;
        return ((seed >>> 0) / 0xffffffff) * 2 - 1;
      };
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let prev = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / irLen;
          const env = (1 - t) ** 2.6;
          const raw = nextRand();
          prev = prev + lpfAlpha * (raw - prev);
          data[i] = prev * env * 0.55;
        }
      }
      this.irCache.set(family, ir);
      return ir;
    } catch {
      return null;
    }
  }

  public clearCache(): void {
    this.irCache.clear();
  }
}
