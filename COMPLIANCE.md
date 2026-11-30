# Compliance Matrix — haX.baby 404 Hackathon (Transmission #002)

Verified against official haX.baby 404 Hackathon Transmission #002 containment gates and judging criteria.

| Gate / Criterion | Requirement | Implementation | Verification Step |
| :--- | :--- | :--- | :--- |
| **GATE 01** | Missing top-level (`/ghost`) and nested (`/deep/lost/page`) routes render custom 404 | `server.ts` catch-all + `vite.config.ts` `base: '/'` + `dist/404.html` | Load `/ghost` & `/deep/lost/page` in browser; verify assets & UI render cleanly |
| **GATE 02** | Document HTTP status MUST be genuine `404 Not Found` (never `200` or `302`) | `server.ts` sends `res.status(404)` on GET & HEAD; `vercel.json` / `netlify.toml` / `_redirects` configured with `404` | Run `curl -I /ghost` and `curl -I /deep/lost/page` -> verify `HTTP/1.1 404 Not Found` |
| **GATE 03** | Built cleanly inside event sprint window | Original codebase authored cleanly from scratch | Git history & clean repo structure |
| **GATE 04** | Honest AI & asset disclosure | Documented in `README.md` | Review `README.md` disclosure section |
| **Audio Policy** | Audio starts muted by default with visible toggle | `audioEnabled = false` default; zero autoplay; `AUDIO: OFF / ON` button | Verify no sound on load; toggle enables Web Audio synthesis |
| **Escape Route** | Clear human explanation + visible way home | Plain-language HTTP 404 note + `RETURN HOME` link to `/home` (`HTTP 200 OK`) | Click `RETURN HOME` -> lands on `/home` (`200 OK`) |
| **Accessibility** | Keyboard navigation, screen reader updates, `prefers-reduced-motion`, 360px+ mobile | Native `<input type="range">`, `aria-live="polite"`, `Escape` closes terminal, `@media (prefers-reduced-motion: reduce)` | Test Tab/Keyboard, reduced-motion, and `320×568`–`1920×1080` viewports |
