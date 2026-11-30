import React, { useRef } from 'react';
import type { AudioMode } from '../utils/audioEngine';

interface ControlDockProps {
  isLocked: boolean;
  terminalOpen: boolean;
  audioMode: AudioMode;
  loadedTrackName: string | null;
  discoveredCount: number;
  totalDiscoveries: number;
  homeHref: string;
  terminalButtonRef: React.RefObject<HTMLButtonElement | null>;
  onRecoverSignal: () => void;
  onToggleTerminal: () => void;
  onToggleAudio: () => void;
  onLoadTrack: (file: File) => void;
  onReset: () => void;
}

const AUDIO_LABELS: Record<AudioMode, { label: string; aria: string }> = {
  sfx: {
    label: 'AUDIO: SFX',
    aria: 'Audio mode: sound effects on. Activate to enable full ambient carrier audio.',
  },
  full: {
    label: 'AUDIO: FULL',
    aria: 'Audio mode: full carrier and sound effects on. Activate to mute all audio.',
  },
  off: {
    label: 'AUDIO: OFF',
    aria: 'Audio muted. Activate to enable sound effects.',
  },
};

export const ControlDock: React.FC<ControlDockProps> = ({
  isLocked,
  terminalOpen,
  audioMode,
  loadedTrackName,
  discoveredCount,
  totalDiscoveries,
  homeHref,
  terminalButtonRef,
  onRecoverSignal,
  onToggleTerminal,
  onToggleAudio,
  onLoadTrack,
  onReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioMeta = AUDIO_LABELS[audioMode];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLoadTrack(file);
    }
    // Allow selecting the same file again if needed
    e.target.value = '';
  };

  return (
    <footer className="boot-controls relative z-20 mx-5 mb-[18px] mt-auto border-t border-[#292929] pt-3.5 md:mx-[42px] md:mb-[26px] md:pt-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Control hierarchy: 1 primary action + concise secondary controls */}
        <nav
          aria-label="Station controls"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5"
        >
          <button
            type="button"
            onClick={onRecoverSignal}
            className={`min-h-[44px] border px-4 py-2 font-mono-tech text-[11px] tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              isLocked
                ? 'border-[#B7FFB7] bg-[#B7FFB7]/10 text-[#B7FFB7] hover:bg-[#B7FFB7]/20'
                : 'border-[#F4F4F4] bg-[#F4F4F4] text-[#050505] hover:bg-[#FFFFFF] active:bg-[#D4D4D4]'
            }`}
          >
            {isLocked ? 'SIGNAL LOCKED' : 'RECOVER SIGNAL'}
          </button>

          <button
            ref={terminalButtonRef}
            type="button"
            onClick={onToggleTerminal}
            aria-expanded={terminalOpen}
            aria-controls="station-terminal"
            className={`min-h-[44px] border px-3.5 py-2 font-mono-tech text-[11px] tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              terminalOpen
                ? 'border-[#F4F4F4] bg-[#161616] text-[#F4F4F4]'
                : 'border-[#292929] bg-[#0B0B0B] text-[#C8C8C8] hover:border-[#686868] hover:text-[#F4F4F4]'
            }`}
          >
            TERMINAL
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioMode !== 'off'}
            aria-label={audioMeta.aria}
            data-testid="audio-mode-toggle"
            data-audio-mode={audioMode}
            className={`min-h-[44px] border px-3.5 py-2 font-mono-tech text-[11px] tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              audioMode === 'full'
                ? 'border-[#F4F4F4] bg-[#161616] text-[#F4F4F4]'
                : audioMode === 'sfx'
                  ? 'border-[#505050] bg-[#0B0B0B] text-[#E6E6E6] hover:border-[#8A8A8A] hover:text-[#FFFFFF]'
                  : 'border-[#292929] bg-[#0B0B0B] text-[#8A8A8A] hover:border-[#686868] hover:text-[#F4F4F4]'
            }`}
          >
            {audioMeta.label}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            onChange={handleFileChange}
            aria-label="Upload custom audio or video file for frequency broadcast"
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={
              loadedTrackName
                ? `Loaded on 104.4 MHz: ${loadedTrackName}. Click to change file.`
                : 'Load a local audio or video file onto the 104.4 MHz frequency'
            }
            aria-label={
              loadedTrackName
                ? `Frequency track loaded: ${loadedTrackName}. Activate to load another file.`
                : 'Load local audio or video file onto the 104.4 MHz frequency'
            }
            data-testid="load-track-button"
            className={`min-h-[44px] border px-3.5 py-2 font-mono-tech text-[11px] tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
              loadedTrackName
                ? 'border-[#B7FFB7]/55 bg-[#0B0B0B] text-[#B7FFB7] hover:border-[#B7FFB7]'
                : 'border-[#292929] bg-[#0B0B0B] text-[#A0A0A0] hover:border-[#686868] hover:text-[#F4F4F4]'
            }`}
          >
            {loadedTrackName ? 'TRACK READY' : 'LOAD AUDIO'}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] border border-[#292929] bg-[#0B0B0B] px-3.5 py-2 font-mono-tech text-[11px] tracking-[0.12em] text-[#A0A0A0] transition-colors hover:border-[#686868] hover:text-[#F4F4F4] active:bg-[#161616] whitespace-nowrap shrink-0"
          >
            RESET
          </button>

          <a
            href={homeHref}
            className="inline-flex min-h-[44px] items-center border border-[#292929] bg-transparent px-3.5 py-2 font-mono-tech text-[11px] tracking-[0.12em] text-[#F4F4F4] transition-colors hover:border-[#F4F4F4] hover:bg-[#111111] whitespace-nowrap shrink-0"
          >
            RETURN HOME
          </a>
        </nav>

        {/* Quiet archival metadata */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono-tech text-[11px] tracking-[0.1em] text-[#8A8A8A] lg:justify-end">
          <span data-testid="fragments-counter">
            FRAGMENTS{' '}
            <span className={discoveredCount > 0 ? 'text-[#B7FFB7]' : 'text-[#C8C8C8]'}>
              {discoveredCount}/{totalDiscoveries}
            </span>
          </span>
          <span aria-hidden="true" className="hidden text-[#383838] sm:inline">
            ·
          </span>
          <span>RELAY 0x0404 · TX-002</span>
        </div>
      </div>
    </footer>
  );
};
