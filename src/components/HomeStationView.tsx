import React from 'react';

const TEST_404_ROUTES = [
  {
    path: '/ghost',
    label: 'Top-level missing route',
    detail: 'Returns genuine HTTP 404 Not Found',
  },
  {
    path: '/deep/lost/page',
    label: 'Nested missing route',
    detail: 'Returns genuine HTTP 404 Not Found with root-relative assets',
  },
  {
    path: '/transmission-002',
    label: 'Archive relay probe',
    detail: 'Enters Relay Station 0x0404 on a broken carrier address',
  },
];

export const HomeStationView: React.FC = () => {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#050505] text-[#F4F4F4]">
      {/* Architectural coordinate backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 coord-grid-micro" />
        <div className="absolute inset-0 coord-grid-macro opacity-70" />
      </div>

      {/* Top status bar */}
      <header className="relative z-10 mx-5 mt-[18px] border-b border-[#292929] pb-3 md:mx-[42px] md:mt-[28px] md:pb-3.5">
        <div className="flex items-center justify-between gap-4 font-mono-tech text-[11px] tracking-[0.12em] md:text-[12px]">
          <div className="flex items-center gap-2 whitespace-nowrap text-[#A0A0A0]">
            <span className="font-medium text-[#F4F4F4]">RELAY INDEX</span>
            <span aria-hidden="true" className="text-[#686868]">
              /
            </span>
            <span>HOME</span>
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap text-[#B7FFB7]">
            <span>HTTP 200 OK</span>
            <span aria-hidden="true" className="inline-block h-2 w-2 bg-[#B7FFB7]" />
          </div>
        </div>
      </header>

      {/* Main home directory */}
      <main className="relative z-10 mx-5 my-auto flex max-w-[1100px] flex-col py-12 md:mx-[42px] md:py-16">
        <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[#8A8A8A]">
          SAFE DESTINATION · RELAY NETWORK GATEWAY
        </p>

        <h1 className="mt-4 max-w-[14ch] text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[0.96] tracking-[-0.035em] text-[#F4F4F4]">
          You are back on the grid.
        </h1>

        <p className="mt-5 max-w-[58ch] text-[15px] leading-[1.65] text-[#A0A0A0] sm:text-[16px]">
          This is the active index node for <strong className="font-semibold text-[#F4F4F4]">404 — The Lost Signal</strong>.
          Any valid route here returns HTTP 200 OK. Follow any nonexistent path below to enter the
          abandoned relay station with a genuine server-side HTTP 404 status code.
        </p>

        <section aria-label="Test HTTP 404 routes" className="mt-10 border-t border-[#292929] pt-6">
          <h2 className="font-mono-tech text-[11px] tracking-[0.14em] text-[#8A8A8A]">
            VERIFY LIVE HTTP 404 ROUTES
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {TEST_404_ROUTES.map((route) => (
              <a
                key={route.path}
                href={route.path}
                className="group flex min-h-[116px] flex-col justify-between border border-[#292929] bg-[#0B0B0B]/90 p-4 transition-colors hover:border-[#F4F4F4] hover:bg-[#111111]"
              >
                <div className="flex items-center justify-between gap-2 font-mono-tech text-[13px] text-[#F4F4F4]">
                  <span className="truncate">{route.path}</span>
                  <span aria-hidden="true" className="text-[#8A8A8A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#F4F4F4]">
                    →
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-[13px] font-medium text-[#E0E0E0]">{route.label}</div>
                  <div className="mt-1 font-mono-tech text-[11px] text-[#8A8A8A]">{route.detail}</div>
                </div>
              </a>
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="/lost-signal"
            className="inline-flex min-h-[44px] items-center border border-[#F4F4F4] bg-[#F4F4F4] px-5 py-2.5 font-mono-tech text-[11px] tracking-[0.12em] text-[#050505] transition-colors hover:bg-[#FFFFFF]"
          >
            ENTER 404 STATION
          </a>
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center border border-[#292929] bg-[#0B0B0B] px-5 py-2.5 font-mono-tech text-[11px] tracking-[0.12em] text-[#C8C8C8] transition-colors hover:border-[#686868] hover:text-[#F4F4F4]"
          >
            OPEN ROOT PREVIEW
          </a>
        </div>
      </main>

      <footer className="relative z-10 mx-5 mb-[18px] mt-auto border-t border-[#292929] pt-3.5 font-mono-tech text-[11px] tracking-[0.1em] text-[#8A8A8A] md:mx-[42px] md:mb-[26px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>404 — THE LOST SIGNAL</span>
          <span>HAX.BABY 404 HACKATHON · TRANSMISSION #002</span>
        </div>
      </footer>
    </div>
  );
};
