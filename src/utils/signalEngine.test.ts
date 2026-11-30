import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIGNAL_CONFIG,
  clampFrequency,
  computeBroadcastFilter,
  computeSignalTelemetry,
  cycleAudioMode,
  deriveSignalPhase,
  formatDriftTimer,
  shouldTriggerMatch100Cue,
} from './signalEngine';

test('clampFrequency restricts values cleanly to 88.0–108.0 MHz with 0.1 precision', () => {
  assert.equal(clampFrequency(50), SIGNAL_CONFIG.MIN_FREQ);
  assert.equal(clampFrequency(150), SIGNAL_CONFIG.MAX_FREQ);
  assert.equal(clampFrequency(104.44), 104.4);
});

test('computeSignalTelemetry peaks at 104.4 MHz and detects lock window within ±0.2 MHz', () => {
  const exact = computeSignalTelemetry(104.4);
  assert.equal(exact.strength, 100);
  assert.equal(exact.inLockWindow, true);
  assert.equal(exact.deltaMhz, 0);

  const edge = computeSignalTelemetry(104.6);
  assert.equal(edge.inLockWindow, true);
  assert.ok(edge.strength >= 96);

  const outside = computeSignalTelemetry(104.7);
  assert.equal(outside.inLockWindow, false);

  const far = computeSignalTelemetry(94.2);
  assert.ok(far.strength < 10);
  assert.equal(far.inLockWindow, false);
});

test('computeSignalTelemetry detects ghost sub-frequency harmonic at 90.4 MHz', () => {
  const ghost = computeSignalTelemetry(90.4);
  assert.equal(ghost.inGhostWindow, true);
  assert.equal(ghost.inLockWindow, false);
  assert.ok(ghost.strength >= 30 && ghost.strength <= 45);
  assert.match(ghost.guidance, /90\.4 MHz/);
  assert.equal(deriveSignalPhase(ghost, false, true), 'harmonic');
});

test('milestone buckets prevent aria-live spam and lock forces milestone 100', () => {
  const low = computeSignalTelemetry(95.0);
  assert.equal(low.milestone, 0);

  const mid = computeSignalTelemetry(101.8);
  assert.ok(mid.milestone === 50 || mid.milestone === 25);

  const high = computeSignalTelemetry(103.5);
  assert.equal(high.milestone, 80);

  const locked = computeSignalTelemetry(104.4, true);
  assert.equal(locked.milestone, 100);
  assert.equal(deriveSignalPhase(locked, true, true), 'locked');
});

test('formatDriftTimer formats elapsed milliseconds accurately', () => {
  assert.equal(formatDriftTimer(0), '00:00.0s');
  assert.equal(formatDriftTimer(14250), '00:14.2s');
  assert.equal(formatDriftTimer(65900), '01:05.9s');
});

test('shouldTriggerMatch100Cue edge-triggers once at 100% and resets cleanly below 92%', () => {
  const hit = shouldTriggerMatch100Cue(false, 100, false);
  assert.deepEqual(hit, { trigger: true, nextWasAtPeak: true });

  // Staying at 100% or hovering at 97% should not re-trigger repeatedly
  const hold = shouldTriggerMatch100Cue(true, 100, false);
  assert.deepEqual(hold, { trigger: false, nextWasAtPeak: true });

  const jitter = shouldTriggerMatch100Cue(true, 97, false);
  assert.deepEqual(jitter, { trigger: false, nextWasAtPeak: true });

  // Dropping below 92% re-arms the cue
  const rearm = shouldTriggerMatch100Cue(true, 88, false);
  assert.deepEqual(rearm, { trigger: false, nextWasAtPeak: false });
});

test('cycleAudioMode rotates cleanly through sfx -> full -> off -> sfx', () => {
  assert.equal(cycleAudioMode('sfx'), 'full');
  assert.equal(cycleAudioMode('full'), 'off');
  assert.equal(cycleAudioMode('off'), 'sfx');
});

test('computeBroadcastFilter silences off-band, muffles mid-band, and opens full spectrum at 100%', () => {
  const offBand = computeBroadcastFilter(12, false);
  assert.equal(offBand.gain, 0);

  const midBand = computeBroadcastFilter(65, false);
  assert.ok(midBand.gain > 0.15 && midBand.gain < 0.7);
  assert.ok(midBand.lowpassHz > 2000 && midBand.lowpassHz < 12000);

  const fullLock = computeBroadcastFilter(100, true);
  assert.equal(fullLock.gain, 0.92);
  assert.equal(fullLock.lowpassHz, 20000);
  assert.equal(fullLock.highpassHz, 20);
});
