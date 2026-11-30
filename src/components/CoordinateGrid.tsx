import React from 'react';

interface CoordinateGridProps {
  isLocked: boolean;
  shockwaveKey: number;
  anomalyOpen: boolean;
  anomalyDiscovered: boolean;
  onToggleAnomaly: () => void;
}

export const CoordinateGrid: React.FC<CoordinateGridProps> = ({
  isLocked,
  shockwaveKey,
  anomalyOpen,
  anomalyDiscovered,
  onToggleAnomaly,
}) => {
  return (
    <>
      {/* Dual-layer pure CSS architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 boot-grid overflow-hidden"
      >
        <div className="absolute inset-0 coord-grid-micro" />
        <div
          className="absolute inset-0 coord-grid-macro transition-opacity duration-700"
          style={{ opacity: isLocked ? 0.95 : 0.72 }}
        />

        {/* Subtle radial edge vignette so center apparatus stays crisp */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 64% 48%, rgba(255,255,255,0.024) 0%, rgba(5,5,5,0) 48%, rgba(5,5,5,0.62) 100%)',
          }}
        />

        {/* Ultra-lightweight SVG surface grain at 0.025 opacity */}
        <svg className="absolute inset-0 h-full w-full opacity-[0.025]" aria-hidden="true">
          <filter id="station-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#station-grain)" />
        </svg>

        {/* Static structural crosshairs at macro intersections (desktop) */}
        <div className="hidden md:block">
          <span
            className="absolute font-mono-tech text-[10px] text-[#353535] select-none"
            style={{ left: '196px', top: '193px' }}
          >
            +
          </span>
          <span
            className="absolute font-mono-tech text-[10px] text-[#353535] select-none"
            style={{ left: '596px', top: '193px' }}
          >
            +
          </span>
          <span
            className="absolute font-mono-tech text-[10px] text-[#353535] select-none"
            style={{ left: '196px', top: '593px' }}
          >
            +
          </span>
          <span
            className="absolute font-mono-tech text-[10px] text-[#353535] select-none"
            style={{ left: '996px', top: '593px' }}
          >
            +
          </span>
        </div>

        {/* Radial lock shockwave pulse propagating across grid */}
        {shockwaveKey > 0 && (
          <div
            key={shockwaveKey}
            className="animate-shockwave absolute left-1/2 top-1/2 h-[380px] w-[380px] rounded-full border border-[#B7FFB7]/60 md:left-[68%] md:top-[48%]"
          />
        )}
      </div>

      {/* Discovery #1: Interactive Coordinate Anomaly Marker on desktop macro-grid margin */}
      <div className="fixed right-[42px] top-[84px] z-20 hidden lg:block">
        <button
          type="button"
          onClick={onToggleAnomaly}
          aria-expanded={anomalyOpen}
          aria-controls="coordinate-anomaly-log"
          aria-label="Inspect coordinate anomaly marker 04.04"
          className={`group flex min-h-[36px] items-center gap-2 border px-2.5 py-1 font-mono-tech text-[11px] tracking-[0.1em] transition-colors ${
            anomalyDiscovered
              ? 'border-[#292929] bg-[#0B0B0B]/95 text-[#B7FFB7]'
              : 'border-[#292929] bg-[#050505]/90 text-[#8A8A8A] hover:border-[#686868] hover:text-[#F4F4F4]'
          }`}
        >
          <span aria-hidden="true" className="text-[12px] leading-none">
            +
          </span>
          <span className="whitespace-nowrap">04.04 N</span>
        </button>

        {anomalyOpen && (
          <div
            id="coordinate-anomaly-log"
            role="region"
            aria-label="Recovered coordinate anomaly fragment"
            className="mt-2 w-[264px] max-w-[calc(100vw-40px)] border border-[#292929] bg-[#0B0B0B]/98 p-3.5 text-left shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#292929] pb-2 font-mono-tech text-[10px] tracking-[0.12em] text-[#A0A0A0]">
              <span>FRAGMENT 01 · GRID NODE</span>
              <button
                type="button"
                onClick={onToggleAnomaly}
                aria-label="Close coordinate anomaly fragment"
                className="px-1 text-[#A0A0A0] hover:text-[#F4F4F4]"
              >
                ×
              </button>
            </div>
            <p className="mt-2.5 font-mono-tech text-[11px] leading-relaxed text-[#F4F4F4]">
              Packet #40404 dropped at hop 17. Relay 0x0404 retained the echo on an unindexed upper
              carrier above 103 MHz.
            </p>
            <p className="mt-2 font-mono-tech text-[10px] text-[#8A8A8A]">
              64°08&apos;N 21°56&apos;W · Logged in station archive
            </p>
          </div>
        )}
      </div>
    </>
  );
};
