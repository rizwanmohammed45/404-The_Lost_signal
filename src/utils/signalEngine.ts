/**
 * Deterministic Carrier-Wave Signal Tuning Engine
 * Pure calculation module — zero DOM/React dependencies.
 */

export const SIGNAL_CONFIG = {
  MIN_FREQ: 88.0,
  MAX_FREQ: 108.0,
  STEP_FREQ: 0.1,
  INITIAL_FREQ: 94.2,
  TARGET_FREQ: 104.4,
  GHOST_FREQ: 90.4,
  LOCK_TOLERANCE: 0.2,
  GHOST_TOLERANCE: 0.25,
  LOCK_HOLD_MS: 800,
  PRIMARY_SIGMA: 2.6,
  GHOST_SIGMA: 0.9,
} as const;

export type SignalPhase = 'offline' | 'scanning' | 'harmonic' | 'acquiring' | 'locked';

export interface SignalTelemetry {
  frequency: number;
  strength: number; // 0 to 100
  deltaMhz: number; // signed distance from target
  absDeltaMhz: number;
  inLockWindow: boolean;
  inGhostWindow: boolean;
  carrierDb: number; // -96 dBm to -12 dBm
  phaseAlignment: number; // 0 to 1 (1 = perfectly aligned)
  guidance: string;
  milestone: 0 | 25 | 50 | 80 | 100;
}

export function clampFrequency(value: number): number {
  const clamped = Math.min(SIGNAL_CONFIG.MAX_FREQ, Math.max(SIGNAL_CONFIG.MIN_FREQ, value));
  return Math.round(clamped * 10) / 10;
}

export function computeSignalTelemetry(rawFrequency: number, isLocked = false): SignalTelemetry {
  const frequency = clampFrequency(rawFrequency);
  const deltaMhz = Math.round((frequency - SIGNAL_CONFIG.TARGET_FREQ) * 10) / 10;
  const absDeltaMhz = Math.abs(deltaMhz);

  // Primary Gaussian resonance curve centered at TARGET_FREQ (104.4 MHz)
  const primaryGaussian = Math.exp(
    -(deltaMhz * deltaMhz) / (2 * SIGNAL_CONFIG.PRIMARY_SIGMA * SIGNAL_CONFIG.PRIMARY_SIGMA)
  );

  // Secondary faint ghost harmonic at GHOST_FREQ (90.4 MHz) — capped at 38% strength
  const ghostDelta = frequency - SIGNAL_CONFIG.GHOST_FREQ;
  const ghostGaussian =
    0.38 *
    Math.exp(-(ghostDelta * ghostDelta) / (2 * SIGNAL_CONFIG.GHOST_SIGMA * SIGNAL_CONFIG.GHOST_SIGMA));

  const combined = Math.max(primaryGaussian, ghostGaussian);
  const inLockWindow = absDeltaMhz <= SIGNAL_CONFIG.LOCK_TOLERANCE + 1e-6;
  const inGhostWindow = Math.abs(ghostDelta) <= SIGNAL_CONFIG.GHOST_TOLERANCE + 1e-6;

  // Deterministic strength percentage (snaps cleanly to 100 when locked or dead-on target)
  let strength = Math.round(combined * 100);
  if (isLocked || absDeltaMhz < 0.05) {
    strength = 100;
  } else if (inLockWindow && strength < 96) {
    strength = 97;
  }
  strength = Math.max(2, Math.min(100, strength));

  // Carrier power in dBm (-96 dBm noise floor -> -14 dBm clean lock)
  const carrierDb = Math.round((-96 + (strength / 100) * 82) * 10) / 10;

  // Phase alignment from 0 (chaotic drift) to 1 (geometric lock)
  const phaseAlignment = isLocked ? 1 : Math.min(0.99, Math.pow(strength / 100, 1.35));

  // Accessible milestone bucketing (prevents aria-live spam on every 0.1 MHz step)
  let milestone: 0 | 25 | 50 | 80 | 100 = 0;
  if (isLocked) {
    milestone = 100;
  } else if (strength >= 80) {
    milestone = 80;
  } else if (strength >= 50) {
    milestone = 50;
  } else if (strength >= 25) {
    milestone = 25;
  }

  let guidance: string;
  if (isLocked) {
    guidance = 'Carrier locked at 104.4 MHz. Archived transmission decrypted.';
  } else if (inLockWindow) {
    guidance = 'Peak carrier detected. Hold frequency to stabilize lock.';
  } else if (inGhostWindow) {
    guidance = 'Ghost harmonic echo at 90.4 MHz — drift offset +14.0 MHz recorded.';
  } else if (strength >= 75) {
    guidance =
      deltaMhz < 0
        ? 'Strong carrier nearby — sweep slightly higher.'
        : 'Strong carrier nearby — sweep slightly lower.';
  } else if (strength >= 40) {
    guidance =
      deltaMhz < 0
        ? 'Carrier rising in upper band. Continue sweeping up.'
        : 'Carrier fading past peak. Sweep lower.';
  } else {
    guidance = 'Sweep carrier dial (88.0–108.0 MHz) to isolate the dormant transmission.';
  }

  return {
    frequency,
    strength,
    deltaMhz,
    absDeltaMhz,
    inLockWindow,
    inGhostWindow,
    carrierDb,
    phaseAlignment,
    guidance,
    milestone,
  };
}

export function deriveSignalPhase(
  telemetry: SignalTelemetry,
  isLocked: boolean,
  hasInteracted: boolean
): SignalPhase {
  if (isLocked) return 'locked';
  if (telemetry.inLockWindow) return 'acquiring';
  if (telemetry.inGhostWindow) return 'harmonic';
  if (hasInteracted || telemetry.strength > 15) return 'scanning';
  return 'offline';
}

export function formatDriftTimer(elapsedMs: number): string {
  const safeMs = Math.max(0, elapsedMs);
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}.${tenths}s`;
}

export function shouldTriggerMatch100Cue(
  wasAtPeak: boolean,
  nextStrength: number,
  isLocked: boolean
): { trigger: boolean; nextWasAtPeak: boolean } {
  if (isLocked) {
    return { trigger: false, nextWasAtPeak: true };
  }
  if (!wasAtPeak && nextStrength === 100) {
    return { trigger: true, nextWasAtPeak: true };
  }
  if (wasAtPeak && nextStrength < 92) {
    return { trigger: false, nextWasAtPeak: false };
  }
  return { trigger: false, nextWasAtPeak: wasAtPeak };
}

export function cycleAudioMode(current: 'sfx' | 'full' | 'off'): 'sfx' | 'full' | 'off' {
  if (current === 'sfx') return 'full';
  if (current === 'full') return 'off';
  return 'sfx';
}

export function computeBroadcastFilter(
  strength: number,
  isLocked: boolean
): {
  gain: number;
  lowpassHz: number;
  highpassHz: number;
} {
  if (isLocked || strength >= 100) {
    return { gain: 0.92, lowpassHz: 20000, highpassHz: 20 };
  }
  if (strength < 30) {
    return { gain: 0, lowpassHz: 650, highpassHz: 420 };
  }
  const t = Math.min(1, Math.max(0, (strength - 30) / 70));
  return {
    gain: Math.round(Math.pow(t, 1.6) * 0.85 * 1000) / 1000,
    lowpassHz: Math.round(650 + Math.pow(t, 2) * 15350),
    highpassHz: Math.round(420 - t * 380),
  };
}
