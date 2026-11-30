import React, { useEffect, useRef, useState } from 'react';
import {
  executeTerminalCommand,
  type TerminalContext,
  type TerminalLine,
} from '../utils/terminalCommands';

interface TerminalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: TerminalContext;
  onDiscoverTrace: () => void;
  onPlayTick: () => void;
}

const INITIAL_LINES: TerminalLine[] = [
  {
    id: 'init-1',
    kind: 'muted',
    text: 'RELAY STATION 0x0404 // SIMULATED TELEMETRY CONSOLE',
  },
  {
    id: 'init-2',
    kind: 'output',
    text: 'Type "help" to list commands, or "scan" to sweep active bands.',
  },
];

export const TerminalDrawer: React.FC<TerminalDrawerProps> = ({
  isOpen,
  onClose,
  context,
  onDiscoverTrace,
  onPlayTick,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_LINES);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [glitchTick, setGlitchTick] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const outputEndRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Focus terminal input immediately when opened
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ block: 'end' });
  }, [lines, isOpen]);

  if (!isOpen) return null;

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    onPlayTick();
    const stamp = Date.now();
    const result = executeTerminalCommand(trimmed, context);

    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIndex(-1);
    setInput('');

    if (result.action === 'clear') {
      setLines([
        {
          id: `clr-${stamp}`,
          kind: 'muted',
          text: 'Buffer purged. Type "help" to list commands.',
        },
      ]);
      return;
    }

    if (result.action === 'exit') {
      onClose();
      return;
    }

    if (result.action === 'glitch') {
      setGlitchTick((n) => n + 1);
    }

    if (result.action === 'discover-trace') {
      onDiscoverTrace();
    }

    const inputEntry: TerminalLine = {
      id: `in-${stamp}`,
      kind: 'input',
      text: `> ${trimmed}`,
    };

    const outputEntries: TerminalLine[] = result.lines.map((line, idx) => ({
      ...line,
      id: `out-${stamp}-${idx}`,
    }));

    setLines((prev) => [...prev.slice(-80), inputEntry, ...outputEntries]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIndex + 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    }
  };

  return (
    <aside
      ref={drawerRef}
      role="dialog"
      aria-modal="false"
      aria-label="Relay Station Terminal"
      data-testid="station-terminal"
      key={glitchTick > 0 ? `term-${glitchTick}` : 'term-steady'}
      className={`fixed bottom-[76px] left-3 right-3 z-40 flex max-h-[62dvh] flex-col border border-[#292929] bg-[#0B0B0B]/98 shadow-2xl sm:left-auto sm:right-5 sm:w-[440px] md:bottom-[86px] md:right-[42px] md:w-[468px] ${
        glitchTick > 0 ? 'animate-brief-glitch' : ''
      }`}
    >
      {/* Terminal header */}
      <div className="flex items-center justify-between border-b border-[#292929] px-4 py-2.5 font-mono-tech text-[11px] tracking-[0.12em]">
        <span className="text-[#F4F4F4]">STATION TERMINAL · 0x0404</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close terminal"
          className="flex min-h-[32px] min-w-[32px] items-center justify-center border border-transparent text-[#A0A0A0] transition-colors hover:border-[#292929] hover:text-[#F4F4F4]"
        >
          ESC ×
        </button>
      </div>

      {/* Output log */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3 font-mono-tech text-[11px] leading-[1.55] sm:text-[12px]"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={`whitespace-pre-wrap break-words ${
              line.kind === 'signal'
                ? 'text-[#B7FFB7]'
                : line.kind === 'error'
                  ? 'text-[#FFFFFF]'
                  : line.kind === 'input'
                    ? 'text-[#F4F4F4]'
                    : line.kind === 'muted'
                      ? 'text-[#8A8A8A]'
                      : 'text-[#C8C8C8]'
            }`}
          >
            {line.text}
          </div>
        ))}
        <div ref={outputEndRef} />
      </div>

      {/* Quick command strip for touch/keyboard convenience */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1E1E1E] px-4 py-2 font-mono-tech text-[10px]">
        {(['help', 'status', 'scan', 'signal', 'decode'] as const).map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => runCommand(cmd)}
            className="min-h-[28px] border border-[#292929] bg-[#050505] px-2 py-0.5 text-[#A0A0A0] transition-colors hover:border-[#686868] hover:text-[#F4F4F4]"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Command input form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#292929] bg-[#050505] px-4 py-2.5"
      >
        <label htmlFor="terminal-command-input" className="sr-only">
          Enter terminal command
        </label>
        <span aria-hidden="true" className="font-mono-tech text-[12px] text-[#8A8A8A]">
          &gt;
        </span>
        <input
          ref={inputRef}
          id="terminal-command-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleInputKeyDown}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Enter command (help, status, scan)..."
          className="min-w-0 flex-1 bg-transparent font-mono-tech text-[12px] text-[#F4F4F4] placeholder-[#686868] focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-[36px] shrink-0 border border-[#292929] px-3 py-1 font-mono-tech text-[10px] tracking-[0.12em] text-[#F4F4F4] transition-colors hover:border-[#686868] hover:bg-[#141414]"
        >
          RUN
        </button>
      </form>
    </aside>
  );
};
