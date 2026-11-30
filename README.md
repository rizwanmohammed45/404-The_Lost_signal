# 404 — THE LOST SIGNAL

An original, atmospheric, technically compliant HTTP 404 experience built for **haX.baby 404 Hackathon — Transmission #002**.

When a visitor requests a nonexistent route (top-level like `/ghost` or deeply nested like `/deep/lost/page`), the server responds with a genuine **`HTTP 404 Not Found`** status code and opens Relay Station `0x0404`—an abandoned deep-network transmission relay attempting to reconnect.

## Features

- **Genuine HTTP 404 Server Architecture**: Custom Express + Vite middleware (`server.ts`) and static/edge configs (`vercel.json`, `netlify.toml`, `public/_redirects`, `dist/404.html`) serve true `404 Not Found` headers for all nonexistent paths while preserving `200 OK` on `/` and `/home`.
- **Custom Hybrid SVG + Canvas Transmission Apparatus**: Precision-drafted radial calibration bezel, counter-rotating segmented orbital rings, orbiting particles, and a live procedural RF carrier waveform rendered on HTML5 Canvas.
- **Deterministic Signal-Tuning Mechanic**: Accessible native `<input type="range">` tuner (`88.0–108.0 MHz`, `0.1 MHz` step) coupled to a Gaussian proximity curve around `104.4 MHz` with an `800ms` lock stabilization threshold and archived dossier reveal.
- **Interactive Station Terminal**: Accessible floating drawer (`TERMINAL` button or `` ` `` shortcut, `Escape` to close, ArrowUp/ArrowDown history) supporting `help`, `status`, `scan`, `signal`, `decode`, `clear`, `exit`, and an undocumented `trace` schematic command.
- **Three Hidden Discoveries**:
  1. Grid coordinate anomaly marker (`+ 04.04 N`)
  2. Ghost sub-frequency harmonic echo at `90.4 MHz`
  3. Hidden terminal schematic (`trace`)
- **Opt-In Procedural Web Audio**: Muted by default (`AUDIO: OFF`), zero external MP3/WAV downloads—synthesizes filtered radio carrier static, terminal ticks, and a harmonic Signal Lock chord natively via Web Audio API.
- **Accessibility & Performance**: Semantic landmarks, keyboard navigation, `aria-live="polite"` milestone updates, WCAG AA contrast, `prefers-reduced-motion` support, and full responsive layout down to `320×568`.

## Running Locally

```bash
npm install
npm run dev
```

Verify genuine HTTP 404 headers:

```bash
curl -I http://localhost:3000/ghost
curl -I http://localhost:3000/deep/lost/page
curl -I http://localhost:3000/home
```

Run logic unit tests & production build:

```bash
npm test
npm run lint
npm run build
npm start
```

## Honest Asset & Tooling Disclosure (GATE 04)

- **Libraries**: React 19, Vite 8, Tailwind CSS 4, Express 4, TypeScript.
- **Fonts**: `DM Sans` and `IBM Plex Mono` via Google Fonts.
- **Visuals & Audio**: 100% original inline SVG, pure CSS coordinate grid, HTML5 Canvas waveform, and procedural Web Audio API synthesis (zero stock photography or external audio files).
- **AI Assistance**: Built with AI-assisted engineering in Google AI Studio.
