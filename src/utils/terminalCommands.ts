/**
 * Fictional Relay Station 0x0404 Terminal Command Processor
 * Pure deterministic command evaluator — zero DOM dependencies.
 */

import { SIGNAL_CONFIG, type SignalTelemetry } from './signalEngine';

export interface TerminalContext {
  telemetry: SignalTelemetry;
  isLocked: boolean;
  requestedPath: string;
  httpStatus: number;
  discoveredCount: number;
  totalDiscoveries: number;
  audioEnabled: boolean;
}

export interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'signal' | 'error' | 'muted';
  text: string;
}

export interface CommandResult {
  lines: Omit<TerminalLine, 'id'>[];
  action?: 'clear' | 'exit' | 'glitch' | 'discover-trace';
}

export const SUPPORTED_COMMANDS = [
  'help',
  'status',
  'scan',
  'signal',
  'decode',
  'clear',
  'exit',
] as const;

export function executeTerminalCommand(
  rawInput: string,
  ctx: TerminalContext
): CommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [] };
  }

  const command = trimmed.split(/\s+/)[0].toLowerCase();

  switch (command) {
    case 'help':
      return {
        lines: [
          { kind: 'muted', text: 'RELAY STATION 0x0404 — FICTIONAL TELEMETRY INTERFACE' },
          { kind: 'output', text: '  help     List available station commands' },
          { kind: 'output', text: '  status   Inspect live carrier diagnostics & HTTP route state' },
          { kind: 'output', text: '  scan     Sweep 88.0–108.0 MHz spectrum for active bands' },
          { kind: 'output', text: '  signal   Read carrier-wave lock calibration protocol' },
          { kind: 'output', text: '  decode   Decrypt buffered transmission (requires Signal Lock)' },
          { kind: 'output', text: '  clear    Purge terminal output buffer' },
          { kind: 'output', text: '  exit     Close terminal drawer' },
        ],
      };

    case 'status':
      return {
        lines: [
          { kind: 'muted', text: 'STATION DIAGNOSTICS (SIMULATED RELAY STATE)' },
          { kind: 'output', text: `  ROUTE REQUESTED : ${ctx.requestedPath}` },
          {
            kind: ctx.httpStatus === 404 ? 'signal' : 'output',
            text: `  HTTP RESPONSE   : ${ctx.httpStatus} ${ctx.httpStatus === 404 ? 'Not Found (Verified)' : 'OK (Root Preview)'}`,
          },
          {
            kind: 'output',
            text: `  TUNED CARRIER   : ${ctx.telemetry.frequency.toFixed(1)} MHz (${ctx.telemetry.carrierDb.toFixed(1)} dBm)`,
          },
          {
            kind: ctx.isLocked ? 'signal' : 'output',
            text: `  SIGNAL INTEGRITY: ${ctx.telemetry.strength}% [${ctx.isLocked ? 'LOCKED' : ctx.telemetry.inLockWindow ? 'ACQUIRING' : 'OFFLINE'}]`,
          },
          {
            kind: 'output',
            text: `  AUDIO SYNTH     : ${ctx.audioEnabled ? 'ACTIVE' : 'MUTED'}`,
          },
          {
            kind: 'output',
            text: `  ARCHIVE SHARDS  : ${ctx.discoveredCount} / ${ctx.totalDiscoveries} recovered`,
          },
        ],
      };

    case 'scan': {
      const bandHint = ctx.isLocked
        ? 'Primary carrier locked cleanly at 104.4 MHz. No residual drift.'
        : 'Anomalous narrowband energy concentrated between 103.5 MHz and 105.5 MHz.';
      return {
        lines: [
          { kind: 'muted', text: 'SWEEPING SPECTRUM 88.0 MHz -> 108.0 MHz...' },
          { kind: 'output', text: '  [ 88.0 –  92.0 MHz ]  Faint ghost echo near 90.4 MHz (-65 dBm)' },
          { kind: 'output', text: '  [ 92.1 – 102.0 MHz ]  Dead carrier floor (-94 dBm)' },
          { kind: 'signal', text: `  [102.1 – 108.0 MHz ]  ${bandHint}` },
          { kind: 'muted', text: '  NOTE: undocumented relay diagnostic detected -> type "trace"' },
        ],
      };
    }

    case 'signal':
      return {
        lines: [
          { kind: 'muted', text: 'CARRIER-WAVE CALIBRATION PROTOCOL' },
          {
            kind: 'output',
            text: `  1. Sweep the frequency control across ${SIGNAL_CONFIG.MIN_FREQ.toFixed(1)}–${SIGNAL_CONFIG.MAX_FREQ.toFixed(1)} MHz.`,
          },
          {
            kind: 'output',
            text: '  2. Watch orbital ring phase alignment and waveform coherence tighten.',
          },
          {
            kind: 'output',
            text: `  3. Hold within ±${SIGNAL_CONFIG.LOCK_TOLERANCE.toFixed(1)} MHz of peak carrier for ${SIGNAL_CONFIG.LOCK_HOLD_MS}ms to engage Signal Lock.`,
          },
          {
            kind: 'output',
            text: '  4. Once locked, the archived transmission decrypts automatically.',
          },
        ],
      };

    case 'decode':
      if (!ctx.isLocked) {
        return {
          action: 'glitch',
          lines: [
            {
              kind: 'error',
              text: `DECODE REJECTED: Signal integrity at ${ctx.telemetry.strength}% (minimum 98% lock required).`,
            },
            {
              kind: 'muted',
              text: 'Tune carrier into peak lock window and retry "decode".',
            },
          ],
        };
      }
      return {
        lines: [
          { kind: 'signal', text: 'DECRYPTION VERIFIED // CHECKSUM 0x0404-TX002' },
          { kind: 'output', text: '  ORIGIN    : RELAY-0404 (NORTH ATLANTIC DRIFT NODE)' },
          { kind: 'output', text: '  CARRIER   : 104.4 MHz STANDING WAVE' },
          {
            kind: 'output',
            text: '  PAYLOAD   : "Not every broken link is empty. Some are quiet rooms keeping a light on for whoever knocks."',
          },
        ],
      };

    case 'trace':
      return {
        action: 'discover-trace',
        lines: [
          { kind: 'signal', text: 'HIDDEN SCHEMATIC UNLOCKED // HOP LOG 0x0404' },
          { kind: 'output', text: '  [ORIGIN] -> [GW-09] -> [NULL] x [MISSING]' },
          { kind: 'output', text: '                            |' },
          { kind: 'signal', text: '                            +-> [0x0404 · 104.4 MHz]' },
          {
            kind: 'muted',
            text: '  OPERATOR NOTE (1998): "If anyone routes here by mistake, leave the dial unlocked."',
          },
        ],
      };

    case 'clear':
      return { action: 'clear', lines: [] };

    case 'exit':
      return { action: 'exit', lines: [] };

    default:
      return {
        action: 'glitch',
        lines: [
          { kind: 'error', text: `Unknown command "${command}".` },
          { kind: 'muted', text: 'Type "help" to list valid station commands.' },
        ],
      };
  }
}
