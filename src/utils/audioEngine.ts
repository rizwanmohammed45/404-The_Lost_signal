/**
 * Procedural Zero-Asset Web Audio Engine
 * Zero external MP3/WAV downloads; never autoplays on page load.
 * Modes:
 * - 'sfx': Silent until user interacts; plays tactile 100% frequency match,
 *          lock stabilization ticks, Signal Lock chord, and terminal clicks.
 * - 'full': Adds continuous analog RF carrier static & harmonic sweep hum.
 * - 'off': Completely muted (zero audio output).
 */

import { computeBroadcastFilter } from './signalEngine';

export type AudioMode = 'sfx' | 'full' | 'off';

export class LostSignalAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private mediaEl: HTMLVideoElement | null = null;
  private mediaObjectUrl: string | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private mediaHighpass: BiquadFilterNode | null = null;
  private mediaLowpass: BiquadFilterNode | null = null;
  private mediaGain: GainNode | null = null;
  private hasTrack = false;
  private mode: AudioMode = 'sfx';

  public getMode(): AudioMode {
    return this.mode;
  }

  public isEnabled(): boolean {
    return this.mode !== 'off';
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.setupGraph();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Call inside any user gesture (pointerdown, keydown, slider input) to unlock Web Audio cleanly. */
  public unlock(): void {
    if (this.mode === 'off') return;
    this.ensureContext();
  }

  public setMode(nextMode: AudioMode, currentStrength: number, isLocked: boolean): AudioMode {
    this.mode = nextMode;

    if (nextMode === 'off') {
      this.muteBuses();
      return 'off';
    }

    const ready = this.ensureContext();
    if (!ready || !this.ctx || !this.sfxBus || !this.ambientBus) {
      this.mode = 'off';
      return 'off';
    }

    const now = this.ctx.currentTime;
    this.sfxBus.gain.cancelScheduledValues(now);
    this.sfxBus.gain.setTargetAtTime(0.65, now, 0.03);

    this.ambientBus.gain.cancelScheduledValues(now);
    if (nextMode === 'full') {
      this.ambientBus.gain.setTargetAtTime(0.24, now, 0.08);
    } else {
      this.ambientBus.gain.setTargetAtTime(0.0001, now, 0.05);
    }

    this.updateCarrier(currentStrength, isLocked);
    this.playTick(nextMode === 'full' ? 640 : 520, 0.04);
    return nextMode;
  }

  /**
   * Loads any local audio or video file (e.g. .mp3, .wav, .mp4) directly into the
   * 104.4 MHz frequency carrier pipeline. The track fades in through an FM filter
   * as signal strength climbs and opens to full clarity at 100% match.
   */
  public loadTrackFromFile(file: File, currentStrength: number, isLocked: boolean): boolean {
    if (typeof window === 'undefined') return false;
    if (this.mode === 'off') {
      this.mode = 'sfx';
    }
    if (!this.ensureContext() || !this.ctx || !this.compressor) {
      return false;
    }

    try {
      if (!this.mediaEl) {
        const el = document.createElement('video');
        el.loop = true;
        el.playsInline = true;
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        this.mediaEl = el;

        this.mediaSource = this.ctx.createMediaElementSource(el);
        this.mediaHighpass = this.ctx.createBiquadFilter();
        this.mediaHighpass.type = 'highpass';
        this.mediaHighpass.frequency.value = 420;

        this.mediaLowpass = this.ctx.createBiquadFilter();
        this.mediaLowpass.type = 'lowpass';
        this.mediaLowpass.frequency.value = 650;

        this.mediaGain = this.ctx.createGain();
        this.mediaGain.gain.value = 0.0001;

        this.mediaSource.connect(this.mediaHighpass);
        this.mediaHighpass.connect(this.mediaLowpass);
        this.mediaLowpass.connect(this.mediaGain);
        this.mediaGain.connect(this.compressor);
      }

      if (this.mediaObjectUrl) {
        URL.revokeObjectURL(this.mediaObjectUrl);
      }

      this.mediaObjectUrl = URL.createObjectURL(file);
      this.mediaEl.src = this.mediaObjectUrl;
      this.mediaEl.load();
      this.hasTrack = true;

      this.updateCarrier(currentStrength, isLocked);
      return true;
    } catch {
      return false;
    }
  }

  private muteBuses(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxBus) {
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(0.0001, now, 0.03);
    }
    if (this.ambientBus) {
      this.ambientBus.gain.cancelScheduledValues(now);
      this.ambientBus.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    if (this.mediaGain) {
      this.mediaGain.gain.cancelScheduledValues(now);
      this.mediaGain.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    if (this.mediaEl && !this.mediaEl.paused) {
      this.mediaEl.pause();
    }
  }

  private setupGraph(): void {
    if (!this.ctx) return;

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.12;
    this.compressor.connect(this.ctx.destination);

    // Dedicated SFX bus (clearly audible, crisp headroom)
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.mode === 'off' ? 0.0001 : 0.65;
    this.sfxBus.connect(this.compressor);

    // Dedicated Ambient RF Carrier bus (silent unless mode === 'full')
    this.ambientBus = this.ctx.createGain();
    this.ambientBus.gain.value = this.mode === 'full' ? 0.24 : 0.0001;
    this.ambientBus.connect(this.compressor);

    // 2-second looping warm pink-tinted noise buffer for radio static floor
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = output[i];
      output[i] *= 2.2;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    this.staticFilter = this.ctx.createBiquadFilter();
    this.staticFilter.type = 'bandpass';
    this.staticFilter.frequency.value = 620;
    this.staticFilter.Q.value = 1.4;

    this.staticGain = this.ctx.createGain();
    this.staticGain.gain.value = 0.09;

    noiseSource.connect(this.staticFilter);
    this.staticFilter.connect(this.staticGain);
    this.staticGain.connect(this.ambientBus);
    noiseSource.start();

    // Subtle low sine carrier hum that rises gently as signal strengthens
    this.carrierOsc = this.ctx.createOscillator();
    this.carrierOsc.type = 'sine';
    this.carrierOsc.frequency.value = 174;

    this.carrierGain = this.ctx.createGain();
    this.carrierGain.gain.value = 0.0001;

    this.carrierOsc.connect(this.carrierGain);
    this.carrierGain.connect(this.ambientBus);
    this.carrierOsc.start();
  }

  public updateCarrier(strength: number, isLocked: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Update procedural RF carrier static + hum (when mode === 'full')
    if (
      this.mode === 'full' &&
      this.staticFilter &&
      this.staticGain &&
      this.carrierOsc &&
      this.carrierGain
    ) {
      const normalized = Math.max(0, Math.min(1, strength / 100));
      const staticLevel = isLocked ? 0.015 : 0.11 * (1 - normalized * 0.78);
      const filterFreq = 480 + normalized * 920;
      const carrierLevel = isLocked ? 0.08 : normalized > 0.25 ? (normalized - 0.25) * 0.13 : 0.001;
      const carrierPitch = isLocked ? 220 : 148 + normalized * 72;

      this.staticGain.gain.setTargetAtTime(staticLevel, now, 0.06);
      this.staticFilter.frequency.setTargetAtTime(filterFreq, now, 0.06);
      this.carrierGain.gain.setTargetAtTime(carrierLevel, now, 0.06);
      this.carrierOsc.frequency.setTargetAtTime(carrierPitch, now, 0.06);
    }

    // 2. Update frequency-coupled custom broadcast audio track (when loaded & unmuted)
    if (this.hasTrack && this.mediaEl && this.mediaGain && this.mediaLowpass && this.mediaHighpass) {
      if (this.mode === 'off') {
        this.mediaGain.gain.setTargetAtTime(0.0001, now, 0.05);
        if (!this.mediaEl.paused) {
          this.mediaEl.pause();
        }
        return;
      }

      const filterState = computeBroadcastFilter(strength, isLocked);
      this.mediaLowpass.frequency.setTargetAtTime(filterState.lowpassHz, now, 0.08);
      this.mediaHighpass.frequency.setTargetAtTime(filterState.highpassHz, now, 0.08);
      this.mediaGain.gain.setTargetAtTime(Math.max(0.0001, filterState.gain), now, 0.08);

      if (filterState.gain > 0.01) {
        if (this.mediaEl.paused) {
          void this.mediaEl.play().catch(() => {
            // Browser gesture policy fallback
          });
        }
      } else if (!this.mediaEl.paused) {
        this.mediaEl.pause();
      }
    }
  }

  public playTick(freq = 720, duration = 0.028): void {
    if (this.mode === 'off') return;
    if (!this.ensureContext() || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Graceful no-op
    }
  }

  /**
   * Fires the instant the tuned frequency hits 100% carrier match.
   * Synthesizes a crystalline harmonic resonance ping + precision telemetry lock-on blip.
   */
  public playFrequencyMatch100(): void {
    if (this.mode === 'off') return;
    if (!this.ensureContext() || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.connect(this.sfxBus);

      // 1. Primary resonant tuning-fork tone (A4 -> A5 shimmer)
      const oscMain = this.ctx.createOscillator();
      const gainMain = this.ctx.createGain();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(440, now);
      oscMain.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      gainMain.gain.setValueAtTime(0.0001, now);
      gainMain.gain.linearRampToValueAtTime(0.32, now + 0.018);
      gainMain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      oscMain.connect(gainMain);
      gainMain.connect(filter);
      oscMain.start(now);
      oscMain.stop(now + 0.5);

      // 2. Crisp precision telemetry ping (E6) marking exact 100% alignment
      const oscPing = this.ctx.createOscillator();
      const gainPing = this.ctx.createGain();
      oscPing.type = 'triangle';
      oscPing.frequency.setValueAtTime(1318.5, now + 0.055);
      gainPing.gain.setValueAtTime(0.0001, now + 0.055);
      gainPing.gain.linearRampToValueAtTime(0.22, now + 0.07);
      gainPing.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      oscPing.connect(gainPing);
      gainPing.connect(filter);
      oscPing.start(now + 0.055);
      oscPing.stop(now + 0.36);
    } catch {
      // Graceful no-op
    }
  }

  /** Subtle ascending harmonic tick played during the 800ms carrier stabilization hold. */
  public playLockStepTick(step: 1 | 2 | 3): void {
    const freqs: Record<1 | 2 | 3, number> = {
      1: 523.25, // C5
      2: 659.25, // E5
      3: 783.99, // G5
    };
    this.playTick(freqs[step], 0.055);
  }

  /**
   * Rich multi-layered Signal Lock confirmation soundscape:
   * warm sub-resonance anchor + ascending open-fifth telemetry chord + relay double-chirp.
   */
  public playLockChime(): void {
    if (this.mode === 'off') return;
    if (!this.ensureContext() || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(4200, now + 0.25);
      filter.connect(this.sfxBus);

      // 1. Warm sub-anchor pulse (A2)
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(110, now);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(0.26, now + 0.03);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      subOsc.connect(subGain);
      subGain.connect(filter);
      subOsc.start(now);
      subOsc.stop(now + 0.75);

      // 2. Ascending serene harmonic lock chord (A3, E4, A4, E5)
      const notes = [220, 329.63, 440, 659.25];
      notes.forEach((hz, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 3 ? 'triangle' : 'sine';
        const start = now + idx * 0.065;
        osc.frequency.setValueAtTime(hz, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.28 / (1 + idx * 0.35), start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(start);
        osc.stop(start + 1.4);
      });

      // 3. High-precision relay confirmation double-chirp
      const chirps = [
        { hz: 1046.5, offset: 0.24 },
        { hz: 1567.98, offset: 0.32 },
      ];
      chirps.forEach(({ hz, offset }) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const start = now + offset;
        osc.frequency.setValueAtTime(hz, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(start);
        osc.stop(start + 0.14);
      });
    } catch {
      // Graceful no-op
    }
  }

  public dispose(): void {
    this.mode = 'off';
    this.hasTrack = false;
    if (this.mediaEl) {
      this.mediaEl.pause();
      this.mediaEl.removeAttribute('src');
      this.mediaEl.load();
      this.mediaEl = null;
    }
    if (this.mediaObjectUrl) {
      URL.revokeObjectURL(this.mediaObjectUrl);
      this.mediaObjectUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
