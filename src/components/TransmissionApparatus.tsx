import React, { useEffect, useRef } from 'react';
import type { SignalTelemetry } from '../utils/signalEngine';

interface TransmissionApparatusProps {
  telemetry: SignalTelemetry;
  isLocked: boolean;
  isScanning: boolean;
  lockProgress: number; // 0 to 1
  reducedMotion: boolean;
  onFocusTuner: () => void;
}

const RADIAL_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const angleDeg = idx * 5;
  const isCardinal = angleDeg % 90 === 0;
  const isMajor = angleDeg % 30 === 0;
  return { angleDeg, isCardinal, isMajor };
});

export const TransmissionApparatus: React.FC<TransmissionApparatusProps> = ({
  telemetry,
  isLocked,
  isScanning,
  lockProgress,
  reducedMotion,
  onFocusTuner,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outerRingRef = useRef<SVGGElement | null>(null);
  const midRingRef = useRef<SVGGElement | null>(null);
  const innerRingRef = useRef<SVGGElement | null>(null);
  const particleRingRef = useRef<SVGGElement | null>(null);

  // Store latest dynamic telemetry in ref so the animation loop never tears down
  const liveRef = useRef({
    strength: telemetry.strength,
    phaseAlignment: telemetry.phaseAlignment,
    frequency: telemetry.frequency,
    isLocked,
    lockProgress,
    reducedMotion,
  });

  useEffect(() => {
    liveRef.current = {
      strength: telemetry.strength,
      phaseAlignment: telemetry.phaseAlignment,
      frequency: telemetry.frequency,
      isLocked,
      lockProgress,
      reducedMotion,
    };
  }, [telemetry.strength, telemetry.phaseAlignment, telemetry.frequency, isLocked, lockProgress, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalWidth = 220;
    const logicalHeight = 96;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalWidth * dpr;
    canvas.height = logicalHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let frameId = 0;
    let time = 0;
    let outerAngle = 0;
    let midAngle = 112;
    let innerAngle = -48;
    let particleAngle = 22;

    const drawFrame = (deltaSec: number) => {
      const { strength, phaseAlignment, frequency, isLocked: locked, reducedMotion: rm } = liveRef.current;
      const coherence = locked ? 1 : phaseAlignment;

      if (!rm) {
        time += deltaSec;

        // Smooth counter-rotation that settles toward crisp 0° alignment at lock
        if (locked) {
          outerAngle += (0 - outerAngle) * Math.min(1, deltaSec * 6);
          midAngle += (0 - midAngle) * Math.min(1, deltaSec * 6);
          innerAngle += (0 - innerAngle) * Math.min(1, deltaSec * 6);
          particleAngle = (particleAngle + deltaSec * 11) % 360;
        } else {
          const driftFactor = 1 - coherence * 0.72;
          outerAngle = (outerAngle + deltaSec * (5.5 * driftFactor + 1.2)) % 360;
          midAngle = (midAngle - deltaSec * (11 * driftFactor + 2.4)) % 360;
          innerAngle = (innerAngle + deltaSec * (17 * driftFactor + 3.2)) % 360;
          particleAngle = (particleAngle + deltaSec * (20 - coherence * 8)) % 360;
        }

        if (outerRingRef.current) {
          outerRingRef.current.setAttribute('transform', `rotate(${outerAngle.toFixed(2)} 240 240)`);
        }
        if (midRingRef.current) {
          midRingRef.current.setAttribute('transform', `rotate(${midAngle.toFixed(2)} 240 240)`);
        }
        if (innerRingRef.current) {
          innerRingRef.current.setAttribute('transform', `rotate(${innerAngle.toFixed(2)} 240 240)`);
        }
        if (particleRingRef.current) {
          particleRingRef.current.setAttribute('transform', `rotate(${particleAngle.toFixed(2)} 240 240)`);
        }
      } else {
        // Static geometric angles reflecting exact alignment in reduced motion mode
        const misalign = (1 - coherence) * 42;
        outerRingRef.current?.setAttribute('transform', `rotate(${misalign.toFixed(1)} 240 240)`);
        midRingRef.current?.setAttribute('transform', `rotate(${(-misalign * 1.4).toFixed(1)} 240 240)`);
        innerRingRef.current?.setAttribute('transform', `rotate(${(misalign * 0.8).toFixed(1)} 240 240)`);
        particleRingRef.current?.setAttribute('transform', 'rotate(0 240 240)');
      }

      // Render real-time procedural Carrier Waveform on inner oscilloscope canvas
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      // Center zero-axis hairline
      ctx.strokeStyle = '#242424';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, logicalHeight / 2);
      ctx.lineTo(logicalWidth, logicalHeight / 2);
      ctx.stroke();

      // Secondary ghost harmonic line (subtle depth)
      const noiseAmount = (1 - coherence) * 20;
      const amp = 10 + coherence * 22;
      const waveCycles = 2.2 + (frequency - 88) * 0.08;
      const phaseShift = rm ? 0 : time * (locked ? 3.2 : 5.5);

      ctx.strokeStyle = locked ? 'rgba(183, 255, 183, 0.25)' : 'rgba(244, 244, 244, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= logicalWidth; x += 2) {
        const nx = x / logicalWidth;
        const envelope = Math.sin(nx * Math.PI);
        const y =
          logicalHeight / 2 +
          Math.sin(nx * Math.PI * 2 * (waveCycles * 0.5) - phaseShift * 0.7) * (amp * 0.55) * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary carrier wave
      ctx.strokeStyle = locked ? '#B7FFB7' : strength >= 80 ? '#FFFFFF' : '#D4D4D4';
      ctx.lineWidth = locked ? 1.85 : 1.35;
      ctx.beginPath();
      for (let x = 0; x <= logicalWidth; x += 2) {
        const nx = x / logicalWidth;
        const envelope = Math.sin(nx * Math.PI);
        const cleanWave = Math.sin(nx * Math.PI * 2 * waveCycles + phaseShift) * amp;
        // Deterministic pseudo-noise so static feels authentically analog/RF
        const rfStatic =
          (Math.sin(x * 0.73 + time * 27) * 0.5 +
            Math.cos(x * 1.91 - time * 39) * 0.35 +
            Math.sin(x * 3.4 + frequency * 7.1) * 0.15) *
          noiseAmount;
        const y = logicalHeight / 2 + (cleanWave * (0.25 + coherence * 0.75) + rfStatic) * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    let lastTs = performance.now();
    const tick = (now: number) => {
      const deltaSec = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      drawFrame(deltaSec);
      if (!liveRef.current.reducedMotion) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    drawFrame(0);
    if (!reducedMotion) {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [reducedMotion, telemetry.frequency, telemetry.strength, isLocked]);

  const activeStroke = isLocked ? '#B7FFB7' : '#F4F4F4';
  const ringOpacity = 0.35 + telemetry.phaseAlignment * 0.65;
  const lockArcCircumference = 2 * Math.PI * 124;
  const lockArcOffset = lockArcCircumference * (1 - (isLocked ? 1 : lockProgress));

  const showScanSweep = isScanning && !isLocked;

  return (
    <div
      data-testid="transmission-apparatus"
      data-locked={isLocked ? 'true' : 'false'}
      data-scanning={showScanSweep ? 'true' : 'false'}
      data-strength={telemetry.strength}
      className="boot-apparatus relative mx-auto flex w-full max-w-[330px] flex-col items-center justify-center sm:max-w-[400px] lg:max-w-[500px] xl:max-w-[540px]"
    >
      {/* Interactive wrapper button for quick focus to the frequency dial */}
      <div className="relative aspect-square w-full">
        {/* Subtle CSS-transform expanding scanning rings while tuning frequency */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[7.5%] transition-opacity duration-300 ${
            showScanSweep ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {showScanSweep && !reducedMotion && (
            <>
              <span className="scan-ring-primary absolute inset-0 rounded-full border border-[#F4F4F4]/45" />
              <span className="scan-ring-secondary absolute inset-0 rounded-full border border-dashed border-[#F4F4F4]/25" />
            </>
          )}
          {showScanSweep && reducedMotion && (
            <span className="absolute inset-[10%] rounded-full border border-dashed border-[#F4F4F4]/30" />
          )}
        </div>

        {/* Subtle CSS-transform rotating radial sweep cursor */}
        {showScanSweep && !reducedMotion && (
          <div
            aria-hidden="true"
            className="scan-arc-sweep pointer-events-none absolute inset-[8%] rounded-full"
          >
            <div className="absolute left-1/2 top-0 h-[18%] w-px -translate-x-1/2 bg-gradient-to-b from-[#F4F4F4]/70 to-transparent" />
            <div className="absolute left-1/2 top-[-2px] h-1 w-1 -translate-x-1/2 bg-[#FFFFFF]" />
          </div>
        )}

        <svg
          viewBox="-12 -12 504 504"
          className="h-full w-full select-none overflow-visible"
          role="img"
          aria-label={`Carrier transmission apparatus tuned to ${telemetry.frequency.toFixed(1)} megahertz, signal strength ${telemetry.strength} percent, status ${isLocked ? 'locked' : 'unlocked'}`}
        >
          {/* Outer precision drafting crosshairs (cleanly inside label orbit) */}
          <line x1="240" y1="16" x2="240" y2="28" stroke="#363636" strokeWidth="1" />
          <line x1="240" y1="452" x2="240" y2="464" stroke="#363636" strokeWidth="1" />
          <line x1="16" y1="240" x2="28" y2="240" stroke="#363636" strokeWidth="1" />
          <line x1="452" y1="240" x2="464" y2="240" stroke="#363636" strokeWidth="1" />

          {/* Static outer calibration boundary */}
          <circle cx="240" cy="240" r="212" fill="none" stroke="#1E1E1E" strokeWidth="1" />
          <circle
            cx="240"
            cy="240"
            r="196"
            fill="none"
            stroke="#292929"
            strokeWidth="1"
            strokeDasharray="2 6"
          />

          {/* 72 radial degree tick marks (0° to 360°) */}
          <g>
            {RADIAL_TICKS.map(({ angleDeg, isCardinal, isMajor }) => {
              const innerR = isCardinal ? 196 : isMajor ? 201 : 206;
              const outerR = 212;
              const illuminated =
                isLocked || (telemetry.strength >= 70 && isMajor) || (telemetry.strength >= 40 && isCardinal);
              return (
                <line
                  key={angleDeg}
                  x1="240"
                  y1={240 - innerR}
                  x2="240"
                  y2={240 - outerR}
                  stroke={isLocked && isMajor ? '#B7FFB7' : illuminated ? '#A0A0A0' : '#2C2C2C'}
                  strokeWidth={isCardinal ? 1.5 : 1}
                  transform={`rotate(${angleDeg} 240 240)`}
                />
              );
            })}
          </g>

          {/* Cardinal degree annotations positioned cleanly outside crosshair ticks */}
          <text
            x="240"
            y="6"
            textAnchor="middle"
            className="font-mono-tech fill-[#8A8A8A] text-[9.5px] tracking-[0.14em]"
          >
            000°
          </text>
          <text
            x="470"
            y="243"
            textAnchor="start"
            className="font-mono-tech fill-[#8A8A8A] text-[9.5px] tracking-[0.14em]"
          >
            090°
          </text>
          <text
            x="240"
            y="482"
            textAnchor="middle"
            className="font-mono-tech fill-[#8A8A8A] text-[9.5px] tracking-[0.14em]"
          >
            180°
          </text>
          <text
            x="10"
            y="243"
            textAnchor="end"
            className="font-mono-tech fill-[#8A8A8A] text-[9.5px] tracking-[0.14em]"
          >
            270°
          </text>

          {/* Outer fragmented orbital structure */}
          <g ref={outerRingRef}>
            <circle
              cx="240"
              cy="240"
              r="182"
              fill="none"
              stroke={activeStroke}
              strokeOpacity={ringOpacity * 0.72}
              strokeWidth="1.25"
              strokeDasharray="88 34 22 46 116 42"
            />
            <circle
              cx="240"
              cy="240"
              r="174"
              fill="none"
              stroke="#3A3A3A"
              strokeWidth="1"
              strokeDasharray="16 20"
            />
            {/* Alignment notch marker at top */}
            <rect
              x="238"
              y="53"
              width="4"
              height="9"
              fill={isLocked ? '#B7FFB7' : '#F4F4F4'}
            />
          </g>

          {/* Mid counter-rotating broken orbital ring */}
          <g ref={midRingRef}>
            <circle
              cx="240"
              cy="240"
              r="152"
              fill="none"
              stroke={activeStroke}
              strokeOpacity={ringOpacity * 0.85}
              strokeWidth="1.5"
              strokeDasharray="64 40 12 24 92 54"
            />
            <line
              x1="240"
              y1="84"
              x2="240"
              y2="96"
              stroke={isLocked ? '#B7FFB7' : '#FFFFFF'}
              strokeWidth="1.5"
            />
            <line
              x1="240"
              y1="384"
              x2="240"
              y2="396"
              stroke={isLocked ? '#B7FFB7' : '#A0A0A0'}
              strokeWidth="1.2"
            />
          </g>

          {/* Orbiting signal particles */}
          <g ref={particleRingRef}>
            <circle cx="240" cy="76" r="2.2" fill={isLocked ? '#B7FFB7' : '#F4F4F4'} />
            <circle cx="384" cy="322" r="1.8" fill={isLocked ? '#B7FFB7' : '#8A8A8A'} />
            <circle cx="96" cy="322" r="1.5" fill="#686868" />
          </g>

          {/* Inner phase ring + lock hold progress ring */}
          <g ref={innerRingRef}>
            <circle
              cx="240"
              cy="240"
              r="134"
              fill="none"
              stroke="#292929"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <path
              d="M 240 106 L 244 114 L 236 114 Z"
              fill={isLocked ? '#B7FFB7' : telemetry.inLockWindow ? '#FFFFFF' : '#787878'}
            />
          </g>

          {/* Core chamber backdrop */}
          <circle cx="240" cy="240" r="124" fill="#070707" stroke="#292929" strokeWidth="1" />

          {/* Lock hold progress arc (fills smoothly over 800ms when holding inside ±0.2 MHz) */}
          <circle
            cx="240"
            cy="240"
            r="124"
            fill="none"
            stroke={isLocked ? '#B7FFB7' : '#F4F4F4'}
            strokeWidth={isLocked || lockProgress > 0 ? 2 : 0}
            strokeDasharray={lockArcCircumference}
            strokeDashoffset={lockArcOffset}
            transform="rotate(-90 240 240)"
          />

          {/* Subtle internal reticle lines */}
          <line x1="130" y1="240" x2="144" y2="240" stroke="#333333" strokeWidth="1" />
          <line x1="336" y1="240" x2="350" y2="240" stroke="#333333" strokeWidth="1" />
          <line x1="240" y1="130" x2="240" y2="144" stroke="#333333" strokeWidth="1" />
          <line x1="240" y1="336" x2="240" y2="350" stroke="#333333" strokeWidth="1" />

          {/* Core header & footer micro-labels */}
          <text
            x="240"
            y="168"
            textAnchor="middle"
            className="font-mono-tech fill-[#8A8A8A] text-[9.5px] tracking-[0.14em]"
          >
            {isLocked ? 'CARRIER LOCKED' : telemetry.inLockWindow ? 'HOLD FREQUENCY' : 'CARRIER SCOPE'}
          </text>
          <text
            x="240"
            y="314"
            textAnchor="middle"
            className={`font-mono-tech text-[11px] tracking-[0.1em] ${
              isLocked ? 'fill-[#B7FFB7]' : 'fill-[#F4F4F4]'
            }`}
          >
            {telemetry.frequency.toFixed(1)} MHz · {telemetry.strength}%
          </text>
        </svg>

        {/* Centered real-time HTML5 Canvas Carrier Waveform */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            data-testid="carrier-waveform-canvas"
            aria-hidden="true"
            className="h-[20%] w-[45.8%] opacity-95"
          />
        </div>

        {/* Clickable core affordance to jump focus directly to the tuner */}
        <button
          type="button"
          onClick={onFocusTuner}
          aria-label="Focus frequency tuner slider"
          className="absolute left-1/2 top-1/2 h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-transparent bg-transparent transition-colors hover:border-[#F4F4F4]/25 focus-visible:border-[#FFFFFF]"
        />
      </div>

      {/* Precision Telemetry Readout Strip anchored cleanly beneath apparatus */}
      <div className="mt-3 grid w-full max-w-[440px] grid-cols-3 border-t border-[#292929] pt-3 font-mono-tech text-[10px] tracking-[0.1em] sm:text-[11px]">
        <div className="pr-2">
          <div className="text-[#8A8A8A]">BAND DRIFT</div>
          <div className={`mt-0.5 font-medium ${isLocked ? 'text-[#B7FFB7]' : 'text-[#F4F4F4]'}`}>
            {isLocked
              ? '0.0 MHz'
              : telemetry.absDeltaMhz > 5
                ? '> 5.0 MHz'
                : `±${telemetry.absDeltaMhz.toFixed(1)} MHz`}
          </div>
        </div>
        <div className="border-x border-[#292929] px-2 text-center">
          <div className="text-[#8A8A8A]">PHASE LOCK</div>
          <div className={`mt-0.5 font-medium ${isLocked ? 'text-[#B7FFB7]' : 'text-[#F4F4F4]'}`}>
            {Math.round(telemetry.phaseAlignment * 100)}%
          </div>
        </div>
        <div className="pl-2 text-right">
          <div className="text-[#8A8A8A]">CARRIER</div>
          <div className={`mt-0.5 font-medium ${isLocked ? 'text-[#B7FFB7]' : 'text-[#F4F4F4]'}`}>
            {telemetry.carrierDb.toFixed(1)} dBm
          </div>
        </div>
      </div>
    </div>
  );
};
