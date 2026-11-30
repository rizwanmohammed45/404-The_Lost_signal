import React from 'react';
import { formatDriftTimer, type SignalPhase } from '../utils/signalEngine';

interface SystemStatusBarProps {
  phase: SignalPhase;
  elapsedMs: number;
  httpStatus: number;
}

const PHASE_LABELS: Record<SignalPhase, string> = {
  offline: 'OFFLINE',
  scanning: 'SCANNING',
  harmonic: 'HARMONIC ECHO',
  acquiring: 'ACQUIRING LOCK',
  locked: 'LOCKED',
};

export const SystemStatusBar: React.FC<SystemStatusBarProps> = ({
  phase,
  elapsedMs,
  httpStatus,
}) => {
  const isLocked = phase === 'locked';
  const isActive = phase === 'scanning' || phase === 'acquiring' || phase === 'harmonic';

  return (
    <header className="boot-status relative z-20 mx-5 mt-[18px] border-b border-[#292929] pb-3 md:mx-[42px] md:mt-[28px] md:pb-3.5">
      <div className="flex items-center justify-between gap-4 font-mono-tech text-[11px] tracking-[0.12em] md:text-[12px]">
        {/* Left node */}
        <div className="flex items-center gap-2 whitespace-nowrap text-[#A0A0A0]">
          <span className="font-medium text-[#F4F4F4]">404</span>
          <span aria-hidden="true" className="text-[#686868]">
            /
          </span>
          <span>LOST SIGNAL</span>
        </div>

        {/* Center node (Desktop) */}
        <div className="hidden items-center gap-3 whitespace-nowrap text-[#8A8A8A] lg:flex">
          <span>SECTOR 0x0404</span>
          <span aria-hidden="true" className="text-[#454545]">
            ·
          </span>
          <span>HTTP {httpStatus}</span>
          <span aria-hidden="true" className="text-[#454545]">
            ·
          </span>
          <span>DRIFT {formatDriftTimer(elapsedMs)}</span>
        </div>

        {/* Right node: Live signal status (text + geometric LED, never color-only) */}
        <div className="flex items-center gap-2.5 whitespace-nowrap">
          <span className="hidden text-[#8A8A8A] sm:inline">SIGNAL STATUS:</span>
          <span
            className={`font-medium transition-colors duration-300 ${
              isLocked
                ? 'text-[#B7FFB7]'
                : isActive
                  ? 'text-[#F4F4F4]'
                  : 'text-[#A0A0A0]'
            }`}
          >
            {PHASE_LABELS[phase]}
          </span>
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 shrink-0 transition-colors duration-300"
            style={{
              backgroundColor: isLocked
                ? '#B7FFB7'
                : isActive
                  ? '#F4F4F4'
                  : '#686868',
            }}
          />
        </div>
      </div>
    </header>
  );
};
