import { type SpectralLine, getCalibratedSpectralLines } from '../data/spectroscopy';
import { gameEvents } from '../tools/gameEvents';

export interface SpectroscopeLineState {
  position: number;
  color: string;
  wavelengthNm: number;
  lit: boolean;
}

export interface SpectroscopeSnapshot {
  z: number;
  lines: SpectroscopeLineState[];
  litCount: number;
  totalLines: number;
  isPureSpectrum: boolean;
}

const LIGHT_DEBOUNCE_MS = 180;
const MIN_LINES = 3;
const MAX_LINES = 5;

const TRIGGER_EVENTS = [
  'particle:collect',
  'hero:near_miss',
  'hero:wavedash',
  'phase:shift',
  'tunnel:use',
  'platform:plasma_bounce',
  'hero:wormhole',
  'checkpoint:reach',
  'hero:ghost_surf'
] as const;

/**
 * « Le Spectroscope Vivant » — transforms the Fraunhofer bar into a playable mastery
 * & harmonic collection system without ever altering physics, speed, or gravity.
 */
export class SpectroscopeSystem {
  private z = 1;
  private lines: SpectroscopeLineState[] = [];
  private litCount = 0;
  private lastLitAtMs = Number.NEGATIVE_INFINITY;
  private unsubs: Array<() => void> = [];

  public reset(z: number): void {
    const safeZ = Math.max(1, Math.min(118, Math.round(z || 1)));
    this.z = safeZ;
    const raw: SpectralLine[] = getCalibratedSpectralLines(safeZ);
    const chosen = this.selectPlayableLines(raw);
    this.lines = chosen.map((l, idx) => ({
      position: Number.isFinite(l.position) ? l.position : (idx + 0.5) / Math.max(1, chosen.length),
      color: l.color,
      wavelengthNm: l.wavelengthNm,
      lit: false
    }));
    this.litCount = 0;
    this.lastLitAtMs = Number.NEGATIVE_INFINITY;
  }

  private selectPlayableLines(raw: SpectralLine[]): SpectralLine[] {
    if (raw.length <= MAX_LINES && raw.length >= MIN_LINES) return raw;
    if (raw.length > MAX_LINES) {
      const picked: SpectralLine[] = [];
      for (let i = 0; i < MAX_LINES; i++) {
        const idx = Math.floor((i * (raw.length - 1)) / (MAX_LINES - 1));
        picked.push(raw[idx]);
      }
      return picked;
    }
    return raw;
  }

  public attach(nowProvider: () => number = () => Date.now()): void {
    this.detach();
    for (const ev of TRIGGER_EVENTS) {
      this.unsubs.push(
        gameEvents.on(ev, () => {
          this.lightNextLine(nowProvider());
        })
      );
    }
  }

  public detach(): void {
    for (const unsub of this.unsubs) {
      unsub();
    }
    this.unsubs = [];
  }

  public lightNextLine(nowMs: number = Date.now()): boolean {
    if (this.litCount >= this.lines.length) return false;
    if (nowMs - this.lastLitAtMs < LIGHT_DEBOUNCE_MS) return false;

    const lineIndex = this.litCount;
    const line = this.lines[lineIndex];
    if (!line) return false;

    line.lit = true;
    this.litCount += 1;
    this.lastLitAtMs = nowMs;

    const isPure = this.isPureSpectrum();
    gameEvents.emit('spectroscope:line_lit', {
      z: this.z,
      lineIndex,
      totalLines: this.lines.length,
      wavelengthNm: line.wavelengthNm,
      isPure
    });
    return true;
  }

  public isPureSpectrum(): boolean {
    return this.lines.length > 0 && this.litCount >= this.lines.length;
  }

  public getLitCount(): number {
    return this.litCount;
  }

  public getTotalLines(): number {
    return this.lines.length;
  }

  public getLines(): readonly SpectroscopeLineState[] {
    return this.lines;
  }

  public getSnapshot(): SpectroscopeSnapshot {
    return {
      z: this.z,
      lines: this.lines,
      litCount: this.litCount,
      totalLines: this.lines.length,
      isPureSpectrum: this.isPureSpectrum()
    };
  }
}
