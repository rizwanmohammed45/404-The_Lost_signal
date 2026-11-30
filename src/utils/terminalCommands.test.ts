import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSignalTelemetry } from './signalEngine';
import { executeTerminalCommand, type TerminalContext } from './terminalCommands';

function makeCtx(overrides: Partial<TerminalContext> = {}): TerminalContext {
  const telemetry = computeSignalTelemetry(94.2, false);
  return {
    telemetry,
    isLocked: false,
    requestedPath: '/deep/lost/page',
    httpStatus: 404,
    discoveredCount: 0,
    totalDiscoveries: 3,
    audioEnabled: false,
    ...overrides,
  };
}

test('help lists all core commands', () => {
  const res = executeTerminalCommand('help', makeCtx());
  const joined = res.lines.map((l) => l.text).join('\n');
  for (const cmd of ['help', 'status', 'scan', 'signal', 'decode', 'clear', 'exit']) {
    assert.ok(joined.includes(cmd), `Expected help output to mention ${cmd}`);
  }
});

test('status reports real route path and HTTP 404 verification', () => {
  const res = executeTerminalCommand('status', makeCtx());
  const joined = res.lines.map((l) => l.text).join('\n');
  assert.match(joined, /\/deep\/lost\/page/);
  assert.match(joined, /404 Not Found/);
});

test('scan reveals upper band hint and subtle trace easter egg hint', () => {
  const res = executeTerminalCommand('scan', makeCtx());
  const joined = res.lines.map((l) => l.text).join('\n');
  assert.match(joined, /103\.5 MHz/);
  assert.match(joined, /trace/);
});

test('decode rejects with glitch when unlocked and succeeds when locked', () => {
  const lockedFail = executeTerminalCommand('decode', makeCtx({ isLocked: false }));
  assert.equal(lockedFail.action, 'glitch');
  assert.equal(lockedFail.lines[0].kind, 'error');

  const lockedOk = executeTerminalCommand(
    'decode',
    makeCtx({ isLocked: true, telemetry: computeSignalTelemetry(104.4, true) })
  );
  assert.equal(lockedOk.action, undefined);
  assert.equal(lockedOk.lines[0].kind, 'signal');
  assert.match(lockedOk.lines[0].text, /DECRYPTION VERIFIED/);
});

test('hidden trace command unlocks discovery action', () => {
  const res = executeTerminalCommand('trace', makeCtx());
  assert.equal(res.action, 'discover-trace');
  assert.match(res.lines[0].text, /HIDDEN SCHEMATIC/);
});

test('clear, exit, and unknown commands behave deterministically', () => {
  assert.equal(executeTerminalCommand('clear', makeCtx()).action, 'clear');
  assert.equal(executeTerminalCommand('exit', makeCtx()).action, 'exit');

  const unknown = executeTerminalCommand('sudo rm -rf', makeCtx());
  assert.equal(unknown.action, 'glitch');
  assert.equal(unknown.lines[0].kind, 'error');
});
