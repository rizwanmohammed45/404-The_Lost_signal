import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Valid non-404 document routes. Every other document route returns a true HTTP 404.
const VALID_DOCUMENT_ROUTES = new Set(['/', '/home']);

const ASSET_EXTENSION_RE =
  /\.(?:js|mjs|cjs|ts|tsx|css|map|png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|json|xml|txt|mp3|wav|ogg|webm|mp4)$/i;

function normalizePath(rawPath: string): string {
  const withoutTrailing = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  return withoutTrailing || '/';
}

function injectRouteStatus(html: string, status: 200 | 404, requestedPath: string): string {
  const safePath = JSON.stringify(requestedPath).replace(/</g, '\\u003c');
  const script = `<script>window.__LOST_SIGNAL_HTTP__={status:${status},path:${safePath}};</script>`;
  return html.replace('</head>', `  ${script}\n  </head>`);
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');

  let vite: import('vite').ViteDevServer | null = null;

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1y',
        immutable: true,
      })
    );
  }

  // Health probe for container orchestrators
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', relay: '0x0404' });
  });

  // Catch-all document router enforcing genuine HTTP 404 for nonexistent routes
  app.use(async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(404).type('text/plain').send('404 Not Found');
      return;
    }

    const cleanPath = normalizePath(req.path);

    // Nonexistent static asset requests should return clean 404 without HTML body
    if (ASSET_EXTENSION_RE.test(cleanPath)) {
      res.status(404).type('text/plain').send('404 Asset Not Found');
      return;
    }

    const isKnownRoute = VALID_DOCUMENT_ROUTES.has(cleanPath);
    const httpStatus: 200 | 404 = isKnownRoute ? 200 : 404;

    try {
      let template: string;
      if (!IS_PROD && vite) {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, rawHtml);
      } else {
        const htmlFile = isKnownRoute ? 'index.html' : '404.html';
        const candidate = path.resolve(__dirname, 'dist', htmlFile);
        const fallback = path.resolve(__dirname, 'dist', 'index.html');
        template = fs.readFileSync(fs.existsSync(candidate) ? candidate : fallback, 'utf-8');
      }

      const html = injectRouteStatus(template, httpStatus, req.originalUrl);

      res
        .status(httpStatus)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': httpStatus === 404 ? 'no-store' : 'no-cache',
          'X-Signal-Relay': '0x0404',
          'X-Signal-Status': httpStatus === 404 ? '404-LOST-SIGNAL' : '200-RELAY-INDEX',
        });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      res.send(html);
    } catch (error) {
      if (vite && error instanceof Error) {
        vite.ssrFixStacktrace(error);
      }
      console.error('[server] Error rendering document:', error);
      res.status(500).type('text/plain').send('Internal Relay Error');
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[404-lost-signal] Relay server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

createServer();
