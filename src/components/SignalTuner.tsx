import React from 'react';
import { SIGNAL_CONFIG, type SignalTelemetry } from '../utils/signalEngine';

interface SignalTunerProps {
  telemetry: SignalTelemetry;
  isLocked: boolean;
  lockProgress: number;
  sliderRef: React.RefObject<HTMLInputElement | null>;
  onChangeFrequency: (next: number) => void;
  onStepFrequency: (delta: number) => void;
}

const STRENGTH_SEGMENTS = 20;
const SCALE_MARKS = [88, 92, 96, 100, 104, 108];

export const SignalTuner: React.FC<SignalTunerProps> = ({
  telemetry,
  isLocked,
  lockProgress,
  sliderRef,
  onChangeFrequency,
  onStepFrequency,
}) => {
  const filledSegments = Math.round((telemetry.strength / 100) * STRENGTH_SEGMENTS);
  const progressPct =
    ((telemetry.frequency - SIGNAL_CONFIG.MIN_FREQ) /
      (SIGNAL_CONFIG.MAX_FREQ - SIGNAL_CONFIG.MIN_FREQ)) *
    100;

  return (
    <section
      aria-label="Signal frequency tuning control"
      className="boot-controls w-full border-t border-[#292929] pt-5"
    >
      {/* Top numeric telemetry row */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <label
            htmlFor="frequency-slider"
            className="block font-mono-tech text-[11px] tracking-[0.12em] text-[#8A8A8A]"
          >
            FREQUENCY
          </label>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono-tech">
            <span
              data-testid="frequency-value"
              className={`text-[28px] font-medium leading-none tracking-[-0.02em] sm:text-[32px] ${
                isLocked ? 'text-[#B7FFB7]' : 'text-[#F4F4F4]'
              }`}
            >
              {telemetry.frequency.toFixed(1)}
            </span>
            <span className="text-[12px] tracking-[0.08em] text-[#8A8A8A]">MHz</span>
          </div>
        </div>

        <div className="text-right">
          <div className="font-mono-tech text-[11px] tracking-[0.12em] text-[#8A8A8A]">
            SIGNAL STRENGTH
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-3">
            <div
              aria-hidden="true"
              className="flex items-end gap-[3px]"
              role="presentation"
            >
              {Array.from({ length: STRENGTH_SEGMENTS }, (_, idx) => {
                const active = idx < filledSegments;
                return (
                  <span
                    key={idx}
                    className="block w-[3px] transition-colors duration-150"
                    style={{
                      height: `${8 + (idx % 4 === 0 ? 6 : idx % 2 === 0 ? 3 : 0)}px`,
                      backgroundColor: !active
                        ? '#222222'
                        : isLocked
                          ? '#B7FFB7'
                          : idx >= 15
                            ? '#FFFFFF'
                            : '#B8B8B8',
                    }}
                  />
                );
              })}
            </div>
            <span
              data-testid="signal-strength-value"
              className={`min-w-[40px] font-mono-tech text-[14px] font-medium ${
                isLocked ? 'text-[#B7FFB7]' : 'text-[#F4F4F4]'
              }`}
            >
              {telemetry.strength}%
            </span>
          </div>
        </div>
      </div>

      {/* Custom tactile slider track + native accessible range input */}
      <div className="mt-4 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onStepFrequency(-0.1)}
          disabled={telemetry.frequency <= SIGNAL_CONFIG.MIN_FREQ}
          aria-label="Decrease frequency by 0.1 MHz"
          className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#292929] bg-[#0B0B0B] font-mono-tech text-[14px] text-[#F4F4F4] transition-colors hover:border-[#686868] hover:bg-[#141414] active:bg-[#1C1C1C] disabled:cursor-not-allowed disabled:opacity-35"
        >
          −
        </button>

        <div className="relative flex-1 py-1">
          {/* Precision horizontal ruler behind native range */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2"
          >
            <div className="h-[2px] w-full bg-[#242424]">
              <div
                className="h-full transition-colors duration-200"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: isLocked ? '#B7FFB7' : '#8A8A8A',
                }}
              />
            </div>
            {/* Fine graduated ticks */}
            <div className="mt-1.5 flex justify-between">
              {Array.from({ length: 21 }, (_, idx) => (
                <span
                  key={idx}
                  className="block w-px bg-[#2A2A2A]"
                  style={{ height: idx % 4 === 0 ? '6px' : '3px' }}
                />
              ))}
            </div>
          </div>

          <input
            ref={sliderRef}
            id="frequency-slider"
            type="range"
            min={SIGNAL_CONFIG.MIN_FREQ}
            max={SIGNAL_CONFIG.MAX_FREQ}
            step={SIGNAL_CONFIG.STEP_FREQ}
            value={telemetry.frequency}
            data-locked={isLocked ? 'true' : 'false'}
            aria-label="Carrier frequency in megahertz"
            aria-valuemin={SIGNAL_CONFIG.MIN_FREQ}
            aria-valuemax={SIGNAL_CONFIG.MAX_FREQ}
            aria-valuenow={telemetry.frequency}
            aria-valuetext={`${telemetry.frequency.toFixed(1)} megahertz, signal strength ${telemetry.strength} percent`}
            onChange={(e) => onChangeFrequency(parseFloat(e.target.value))}
            className="signal-slider relative z-10"
          />

          <div
            aria-hidden="true"
            className="mt-0.5 flex justify-between font-mono-tech text-[10px] text-[#787878]"
          >
            {SCALE_MARKS.map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStepFrequency(0.1)}
          disabled={telemetry.frequency >= SIGNAL_CONFIG.MAX_FREQ}
          aria-label="Increase frequency by 0.1 MHz"
          className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#292929] bg-[#0B0B0B] font-mono-tech text-[14px] text-[#F4F4F4] transition-colors hover:border-[#686868] hover:bg-[#141414] active:bg-[#1C1C1C] disabled:cursor-not-allowed disabled:opacity-35"
        >
          +
        </button>
      </div>

      {/* Dynamic guidance & lock stabilization bar */}
      <div className="mt-3 min-h-[38px]">
        {telemetry.inLockWindow && !isLocked ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono-tech text-[11px] tracking-[0.06em] text-[#F4F4F4]">
              <span>STABILIZING CARRIER LOCK...</span>
              <span>{Math.round(lockProgress * 100)}%</span>
            </div>
            <div className="h-[2px] w-full bg-[#222222]">
              <div
                className="h-full bg-[#B7FFB7] transition-[width] duration-75"
                style={{ width: `${Math.round(lockProgress * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          <p
            className={`font-mono-tech text-[11px] leading-relaxed tracking-[0.03em] ${
              isLocked
                ? 'text-[#B7FFB7]'
                : telemetry.inGhostWindow
                  ? 'text-[#F4F4F4]'
                  : 'text-[#A0A0A0]'
            }`}
          >
            {telemetry.guidance}
          </p>
        )}
      </div>
    </section>
  );
};
