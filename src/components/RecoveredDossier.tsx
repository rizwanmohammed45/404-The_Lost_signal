import React from 'react';

interface RecoveredDossierProps {
  requestedPath: string;
  onReset: () => void;
  onInspectTuner: () => void;
}

export const RecoveredDossier: React.FC<RecoveredDossierProps> = ({
  requestedPath,
  onReset,
  onInspectTuner,
}) => {
  return (
    <section
      aria-label="Recovered transmission archive"
      data-testid="recovered-dossier"
      className="animate-dossier mt-4 border border-[#292929] bg-[#0B0B0B]/95 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] pb-3 font-mono-tech text-[11px] tracking-[0.12em]">
        <span className="text-[#B7FFB7]">SIGNAL RECOVERED · 104.4 MHz</span>
        <span className="text-[#8A8A8A]">ARCHIVE TX-002</span>
      </div>

      <div className="mt-4 space-y-3 text-[14px] leading-[1.65] text-[#E6E6E6] sm:text-[15px]">
        <p>
          You arrived here looking for{' '}
          <span className="font-mono-tech text-[13px] text-[#F4F4F4]">{requestedPath}</span>. That
          address went dark years ago, but the relay never stopped listening.
        </p>
        <p className="text-[#A0A0A0]">
          Every dead link on the network leaves a quiet pocket behind—a room where unrouted packets
          settle like dust until someone tunes the dial by hand. Thank you for knocking.
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#292929] pt-3.5 font-mono-tech text-[10px] tracking-[0.08em] sm:text-[11px]">
        <div>
          <dt className="text-[#8A8A8A]">ORIGIN RELAY</dt>
          <dd className="mt-0.5 text-[#F4F4F4]">STATION 0x0404</dd>
        </div>
        <div>
          <dt className="text-[#8A8A8A]">COORDINATES</dt>
          <dd className="mt-0.5 text-[#F4F4F4]">64°08&apos;N 21°56&apos;W</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onReset}
          className="min-h-[44px] border border-[#B7FFB7]/60 bg-[#050505] px-4 py-2 font-mono-tech text-[11px] tracking-[0.12em] text-[#B7FFB7] transition-colors hover:bg-[#B7FFB7] hover:text-[#050505] whitespace-nowrap"
        >
          RESET SIGNAL
        </button>
        <button
          type="button"
          onClick={onInspectTuner}
          className="min-h-[44px] border border-[#292929] bg-transparent px-4 py-2 font-mono-tech text-[11px] tracking-[0.12em] text-[#A0A0A0] transition-colors hover:border-[#686868] hover:text-[#F4F4F4] whitespace-nowrap"
        >
          RETURN TO TUNER
        </button>
      </div>
    </section>
  );
};
