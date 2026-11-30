import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { CoordinateGrid } from './components/CoordinateGrid';
import { HomeStationView } from './components/HomeStationView';
import { RecoveredDossier } from './components/RecoveredDossier';
import { SignalTuner } from './components/SignalTuner';
import { SystemStatusBar } from './components/SystemStatusBar';
import { TerminalDrawer } from './components/TerminalDrawer';
import { TransmissionApparatus } from './components/TransmissionApparatus';
import { LostSignalAudioEngine, type AudioMode } from './utils/audioEngine';
import {
  SIGNAL_CONFIG,
  clampFrequency,
  computeSignalTelemetry,
  cycleAudioMode,
  deriveSignalPhase,
  shouldTriggerMatch100Cue,
} from './utils/signalEngine';

declare global {
  interface Window {
    __LOST_SIGNAL_HTTP__?: {
      status: number;
      path: string;
    };
  }
}

const TOTAL_DISCOVERIES = 3;

function getRouteMeta(): { pathname: string; httpStatus: number } {
  if (typeof window === 'undefined') {
    return { pathname: '/', httpStatus: 200 };
  }
  const pathname = window.location.pathname || '/';
  const injected = window.__LOST_SIGNAL_HTTP__;
  if (injected && typeof injected.status === 'number') {
    return { pathname, httpStatus: injected.status };
  }
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return {
    pathname,
    httpStatus: clean === '/' || clean === '/home' ? 200 : 404,
  };
}

export default function App() {
  const routeMeta = useMemo(() => getRouteMeta(), []);
  const cleanPath =
    routeMeta.pathname.length > 1 ? routeMeta.pathname.replace(/\/+$/, '') : routeMeta.pathname;

  // Safe HTTP 200 home destination when user clicks RETURN HOME
  if (cleanPath === '/home') {
    return <HomeStationView />;
  }

  return <LostSignalStation requestedPath={routeMeta.pathname} httpStatus={routeMeta.httpStatus} />;
}

interface LostSignalStationProps {
  requestedPath: string;
  httpStatus: number;
}

function LostSignalStation({ requestedPath, httpStatus }: LostSignalStationProps) {
  const [frequency, setFrequency] = useState<number>(SIGNAL_CONFIG.INITIAL_FREQ);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [showDossier, setShowDossier] = useState(false);
  const [lockProgress, setLockProgress] = useState(0);
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [anomalyOpen, setAnomalyOpen] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioMode>('sfx');
  const [loadedTrackName, setLoadedTrackName] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [discoveries, setDiscoveries] = useState<{
    anomaly: boolean;
    harmonic: boolean;
    trace: boolean;
  }>({
    anomaly: false,
    harmonic: false,
    trace: false,
  });

  const sliderRef = useRef<HTMLInputElement | null>(null);
  const terminalButtonRef = useRef<HTMLButtonElement | null>(null);
  const audioRef = useRef<LostSignalAudioEngine | null>(null);
  const lastMilestoneRef = useRef<number>(0);
  const wasAtPeakRef = useRef<boolean>(false);
  const scanTimerRef = useRef<number | null>(null);

  const triggerScanningPulse = useCallback(() => {
    setIsScanning(true);
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
    }
    scanTimerRef.current = window.setTimeout(() => {
      setIsScanning(false);
      scanTimerRef.current = null;
    }, 650);
  }, []);

  const configuredHome = import.meta.env.VITE_HOME_URL;
  const homeHref =
    configuredHome && !configuredHome.includes('localhost:5173')
      ? configuredHome
      : '/home';

  const telemetry = useMemo(
    () => computeSignalTelemetry(frequency, isLocked),
    [frequency, isLocked]
  );

  const phase = useMemo(
    () => deriveSignalPhase(telemetry, isLocked, hasInteracted),
    [telemetry, isLocked, hasInteracted]
  );

  const discoveredCount =
    (discoveries.anomaly ? 1 : 0) +
    (discoveries.harmonic ? 1 : 0) +
    (discoveries.trace ? 1 : 0);

  // Lazy-init audio engine instance and dispose cleanly on unmount
  useEffect(() => {
    audioRef.current = new LostSignalAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
      if (scanTimerRef.current !== null) {
        window.clearTimeout(scanTimerRef.current);
      }
    };
  }, []);

  // Track prefers-reduced-motion reactively
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Drift timer in top status bar (100ms tabular tick; static 1s tick under reduced motion)
  useEffect(() => {
    const start = Date.now();
    const interval = window.setInterval(
      () => {
        setElapsedMs(Date.now() - start);
      },
      reducedMotion ? 1000 : 100
    );
    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  // Sync procedural audio carrier with signal strength
  useEffect(() => {
    audioRef.current?.updateCarrier(telemetry.strength, isLocked);
  }, [telemetry.strength, isLocked]);

  // Discovery #2: Ghost harmonic resonance at 90.4 MHz
  useEffect(() => {
    if (telemetry.inGhostWindow && !discoveries.harmonic) {
      setDiscoveries((prev) => ({ ...prev, harmonic: true }));
      setLiveAnnouncement(
        'Ghost harmonic echo discovered at 90.4 megahertz. Drift offset plus 14.0 megahertz recorded.'
      );
      audioRef.current?.playTick(392, 0.08);
    }
  }, [telemetry.inGhostWindow, discoveries.harmonic]);

  // Accessible milestone announcements (25%, 50%, 80%) without spamming every 0.1 MHz
  useEffect(() => {
    if (isLocked) return;
    if (telemetry.milestone !== lastMilestoneRef.current) {
      lastMilestoneRef.current = telemetry.milestone;
      if (telemetry.milestone === 25) {
        setLiveAnnouncement('Signal strength reached 25 percent.');
      } else if (telemetry.milestone === 50) {
        setLiveAnnouncement('Signal strength reached 50 percent. Carrier rising.');
      } else if (telemetry.milestone === 80) {
        setLiveAnnouncement('Signal strength above 80 percent. Approaching carrier lock.');
      }
    }
  }, [telemetry.milestone, isLocked]);

  // Trigger immediate 100% frequency match sound effect on rising edge
  useEffect(() => {
    const { trigger, nextWasAtPeak } = shouldTriggerMatch100Cue(
      wasAtPeakRef.current,
      telemetry.strength,
      isLocked
    );
    wasAtPeakRef.current = nextWasAtPeak;
    if (trigger) {
      audioRef.current?.playFrequencyMatch100();
      setLiveAnnouncement('Exact 100 percent carrier frequency matched. Hold to engage lock.');
    }
  }, [telemetry.strength, isLocked]);

  // Deterministic 800ms hold-to-lock timer inside ±0.2 MHz of 104.4 MHz with rising audio cues
  useEffect(() => {
    if (isLocked) {
      setLockProgress(1);
      return;
    }
    if (!telemetry.inLockWindow) {
      setLockProgress(0);
      return;
    }

    const holdStart = performance.now();
    let lastTickStep = 0;

    const interval = window.setInterval(() => {
      const ratio = Math.min(1, (performance.now() - holdStart) / SIGNAL_CONFIG.LOCK_HOLD_MS);
      setLockProgress(ratio);

      if (ratio >= 0.25 && lastTickStep < 1) {
        lastTickStep = 1;
        audioRef.current?.playLockStepTick(1);
      } else if (ratio >= 0.55 && lastTickStep < 2) {
        lastTickStep = 2;
        audioRef.current?.playLockStepTick(2);
      } else if (ratio >= 0.82 && lastTickStep < 3) {
        lastTickStep = 3;
        audioRef.current?.playLockStepTick(3);
      }

      if (ratio >= 1) {
        window.clearInterval(interval);
        setFrequency(SIGNAL_CONFIG.TARGET_FREQ);
        setIsLocked(true);
        setShowDossier(true);
        setShockwaveKey((k) => k + 1);
        lastMilestoneRef.current = 100;
        setLiveAnnouncement(
          'Signal locked at 104.4 megahertz. Archived transmission dossier decrypted.'
        );
        audioRef.current?.playLockChime();
      }
    }, 40);

    return () => window.clearInterval(interval);
  }, [telemetry.inLockWindow, isLocked]);

  // Global keyboard shortcut (` or ~) to toggle terminal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '`' && e.key !== '~') return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        if ((document.activeElement as HTMLInputElement).type !== 'range') {
          return;
        }
      }
      e.preventDefault();
      setTerminalOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleFrequencyChange = useCallback(
    (next: number) => {
      const clamped = clampFrequency(next);
      audioRef.current?.unlock();
      setHasInteracted(true);
      setFrequency(clamped);
      triggerScanningPulse();
      if (isLocked && Math.abs(clamped - SIGNAL_CONFIG.TARGET_FREQ) > SIGNAL_CONFIG.LOCK_TOLERANCE) {
        setIsLocked(false);
        setShowDossier(false);
        setLockProgress(0);
      }
    },
    [isLocked, triggerScanningPulse]
  );

  const handleStepFrequency = useCallback(
    (delta: number) => {
      audioRef.current?.unlock();
      setHasInteracted(true);
      triggerScanningPulse();
      setFrequency((prev) => {
        const next = clampFrequency(prev + delta);
        if (isLocked && Math.abs(next - SIGNAL_CONFIG.TARGET_FREQ) > SIGNAL_CONFIG.LOCK_TOLERANCE) {
          setIsLocked(false);
          setShowDossier(false);
          setLockProgress(0);
        }
        return next;
      });
      audioRef.current?.playTick(620, 0.02);
    },
    [isLocked, triggerScanningPulse]
  );

  const handleFocusTuner = useCallback(() => {
    if (showDossier) {
      setShowDossier(false);
      window.setTimeout(() => {
        sliderRef.current?.focus();
      }, 20);
      return;
    }
    sliderRef.current?.focus();
    sliderRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  }, [showDossier, reducedMotion]);

  const handleRecoverSignalClick = useCallback(() => {
    audioRef.current?.unlock();
    if (isLocked) {
      setShowDossier((prev) => !prev);
      return;
    }
    setHasInteracted(true);
    sliderRef.current?.focus();
    sliderRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    audioRef.current?.playTick(540, 0.03);
  }, [isLocked, reducedMotion]);

  const handleToggleAudio = useCallback(() => {
    if (!audioRef.current) return;
    const desired = cycleAudioMode(audioMode);
    const applied = audioRef.current.setMode(desired, telemetry.strength, isLocked);
    setAudioMode(applied);
    if (applied === 'full') {
      setLiveAnnouncement('Full ambient carrier and sound effects enabled.');
    } else if (applied === 'sfx') {
      setLiveAnnouncement('Frequency match and lock sound effects enabled.');
    } else {
      setLiveAnnouncement('All station audio muted.');
    }
  }, [audioMode, telemetry.strength, isLocked]);

  const handleLoadTrack = useCallback(
    (file: File) => {
      if (!audioRef.current) return;
      const ok = audioRef.current.loadTrackFromFile(file, telemetry.strength, isLocked);
      if (ok) {
        setLoadedTrackName(file.name);
        if (audioMode === 'off') {
          setAudioMode('sfx');
        }
        setLiveAnnouncement(
          `Audio track ${file.name} bound to 104.4 megahertz carrier. Tune to 100 percent for full clarity.`
        );
      }
    },
    [audioMode, telemetry.strength, isLocked]
  );

  const handleToggleTerminal = useCallback(() => {
    setTerminalOpen((prev) => {
      const next = !prev;
      if (!next) {
        window.setTimeout(() => terminalButtonRef.current?.focus(), 20);
      }
      return next;
    });
    audioRef.current?.playTick(660, 0.025);
  }, []);

  const handleCloseTerminal = useCallback(() => {
    setTerminalOpen(false);
    window.setTimeout(() => terminalButtonRef.current?.focus(), 20);
  }, []);

  const handleToggleAnomaly = useCallback(() => {
    setAnomalyOpen((prev) => !prev);
    setDiscoveries((prev) => {
      if (!prev.anomaly) {
        setLiveAnnouncement('Hidden coordinate anomaly fragment discovered.');
        return { ...prev, anomaly: true };
      }
      return prev;
    });
    audioRef.current?.playTick(480, 0.03);
  }, []);

  const handleDiscoverTrace = useCallback(() => {
    setDiscoveries((prev) => {
      if (!prev.trace) {
        setLiveAnnouncement('Hidden relay schematic discovered in terminal.');
        return { ...prev, trace: true };
      }
      return prev;
    });
  }, []);

  const handleReset = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setIsScanning(false);
    setFrequency(SIGNAL_CONFIG.INITIAL_FREQ);
    setHasInteracted(false);
    setIsLocked(false);
    setShowDossier(false);
    setLockProgress(0);
    setAnomalyOpen(false);
    lastMilestoneRef.current = 0;
    wasAtPeakRef.current = false;
    setLiveAnnouncement('Signal state reset to 94.2 megahertz offline.');
    audioRef.current?.playTick(360, 0.04);
  }, []);

  const terminalContext = useMemo(
    () => ({
      telemetry,
      isLocked,
      requestedPath,
      httpStatus,
      discoveredCount,
      totalDiscoveries: TOTAL_DISCOVERIES,
      audioEnabled: audioMode !== 'off',
    }),
    [telemetry, isLocked, requestedPath, httpStatus, discoveredCount, audioMode]
  );

  return (
    <div
      data-testid="lost-signal-app"
      data-signal-phase={phase}
      className="relative flex min-h-dvh flex-col bg-[#050505] text-[#F4F4F4] lg:h-dvh lg:overflow-hidden"
    >
      {/* Screen-reader live region for meaningful signal milestones */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Dual-layer architectural coordinate grid + lock shockwave + Discovery #1 */}
      <CoordinateGrid
        isLocked={isLocked}
        shockwaveKey={shockwaveKey}
        anomalyOpen={anomalyOpen}
        anomalyDiscovered={discoveries.anomaly}
        onToggleAnomaly={handleToggleAnomaly}
      />

      {/* A. Top System Status Bar */}
      <SystemStatusBar phase={phase} elapsedMs={elapsedMs} httpStatus={httpStatus} />

      {/* Main Asymmetric Transmission Viewport */}
      <main className="relative z-10 mx-5 flex flex-1 flex-col justify-between gap-8 py-6 md:mx-[42px] md:py-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-4">
        {/* Left Column (~44% width on desktop): B. Editorial Title + D. Tuner or E. Dossier */}
        <div className="flex flex-col justify-center lg:col-span-5 lg:pr-2">
          <div className="boot-title">
            <h1 className="text-[clamp(2.5rem,11vw,3.5rem)] font-semibold leading-[0.94] tracking-[-0.035em] text-[#F4F4F4] sm:text-[clamp(3.25rem,6vw,5.75rem)] xl:text-[clamp(3.75rem,5.8vw,6.25rem)]">
              <span className="block">YOU FOUND</span>
              <span className="block">NOTHING.</span>
            </h1>

            <p className="mt-4 text-[clamp(1.0625rem,1.5vw,1.375rem)] font-normal leading-[1.35] text-[#A0A0A0] md:mt-5">
              But there is something here.
            </p>

            <p className="mt-3 max-w-[48ch] font-mono-tech text-[11px] leading-[1.6] tracking-[0.04em] text-[#8A8A8A] sm:text-[12px]">
              {httpStatus === 404 ? (
                <>
                  Route <span className="text-[#C8C8C8]">{requestedPath}</span> does not exist
                  (HTTP 404). Your request woke dormant Relay Station 0x0404.
                </>
              ) : (
                <>
                  Relay Station 0x0404 active. Any nonexistent URL on this host returns HTTP 404
                  and routes here automatically.
                </>
              )}
            </p>
          </div>

          <div className="mt-6 md:mt-8">
            {showDossier ? (
              <RecoveredDossier
                requestedPath={requestedPath}
                onReset={handleReset}
                onInspectTuner={handleFocusTuner}
              />
            ) : (
              <SignalTuner
                telemetry={telemetry}
                isLocked={isLocked}
                lockProgress={lockProgress}
                sliderRef={sliderRef}
                onChangeFrequency={handleFrequencyChange}
                onStepFrequency={handleStepFrequency}
              />
            )}
          </div>
        </div>

        {/* Right Column (~56% width on desktop): C. Central Transmission Apparatus */}
        <div className="flex flex-col items-center justify-center lg:col-span-7 lg:pl-4">
          {/* Mobile / Tablet inline Discovery #1 marker (never overlaps headline) */}
          <div className="mb-4 flex w-full max-w-[440px] flex-col items-end lg:hidden">
            <button
              type="button"
              onClick={handleToggleAnomaly}
              aria-expanded={anomalyOpen}
              aria-controls="coordinate-anomaly-log-mobile"
              aria-label="Inspect coordinate anomaly marker 04.04"
              className={`flex min-h-[36px] items-center gap-2 border px-2.5 py-1 font-mono-tech text-[11px] tracking-[0.1em] transition-colors ${
                discoveries.anomaly
                  ? 'border-[#292929] bg-[#0B0B0B] text-[#B7FFB7]'
                  : 'border-[#292929] bg-[#050505] text-[#8A8A8A] hover:border-[#686868] hover:text-[#F4F4F4]'
              }`}
            >
              <span aria-hidden="true">+</span>
              <span>04.04 N</span>
            </button>

            {anomalyOpen && (
              <div
                id="coordinate-anomaly-log-mobile"
                role="region"
                aria-label="Recovered coordinate anomaly fragment"
                className="mt-2 w-full border border-[#292929] bg-[#0B0B0B]/98 p-3.5 text-left"
              >
                <div className="flex items-center justify-between border-b border-[#292929] pb-2 font-mono-tech text-[10px] tracking-[0.12em] text-[#A0A0A0]">
                  <span>FRAGMENT 01 · GRID NODE</span>
                  <button
                    type="button"
                    onClick={handleToggleAnomaly}
                    aria-label="Close coordinate anomaly fragment"
                    className="px-1 text-[#A0A0A0] hover:text-[#F4F4F4]"
                  >
                    ×
                  </button>
                </div>
                <p className="mt-2.5 font-mono-tech text-[11px] leading-relaxed text-[#F4F4F4]">
                  Packet #40404 dropped at hop 17. Relay 0x0404 retained the echo on an unindexed
                  upper carrier above 103 MHz.
                </p>
                <p className="mt-2 font-mono-tech text-[10px] text-[#8A8A8A]">
                  64°08&apos;N 21°56&apos;W · Logged in station archive
                </p>
              </div>
            )}
          </div>

          <TransmissionApparatus
            telemetry={telemetry}
            isLocked={isLocked}
            isScanning={isScanning}
            lockProgress={lockProgress}
            reducedMotion={reducedMotion}
            onFocusTuner={handleFocusTuner}
          />
        </div>
      </main>

      {/* G. Floating Interactive Terminal Drawer */}
      <TerminalDrawer
        isOpen={terminalOpen}
        onClose={handleCloseTerminal}
        context={terminalContext}
        onDiscoverTrace={handleDiscoverTrace}
        onPlayTick={() => audioRef.current?.playTick(720, 0.02)}
      />

      {/* H. Secondary Control Dock & System Footer */}
      <ControlDock
        isLocked={isLocked}
        terminalOpen={terminalOpen}
        audioMode={audioMode}
        loadedTrackName={loadedTrackName}
        discoveredCount={discoveredCount}
        totalDiscoveries={TOTAL_DISCOVERIES}
        homeHref={homeHref}
        terminalButtonRef={terminalButtonRef}
        onRecoverSignal={handleRecoverSignalClick}
        onToggleTerminal={handleToggleTerminal}
        onToggleAudio={handleToggleAudio}
        onLoadTrack={handleLoadTrack}
        onReset={handleReset}
      />
    </div>
  );
}
