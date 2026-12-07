import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adminRouter } from './src/routes/admin.ts';
import { authRouter } from './src/routes/auth.ts';
import { publicRouter } from './src/routes/public.ts';
import { usabilityRouter } from './src/routes/usability.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Cabeceras básicas de seguridad (compatibles con entorno iframe de vista previa)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self)');
    next();
  });

  // CORS: permite mismo origen, dominios de vista previa y orígenes configurados sin bloquear recursos estáticos
  const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use('/api', (req, res, next) => {
    const requestHost = req.get('x-forwarded-host') || req.get('host');
    return cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (configuredOrigins.includes(origin)) return callback(null, true);
        if (process.env.APP_URL && origin === process.env.APP_URL) {
          return callback(null, true);
        }
        try {
          const parsed = new URL(origin);
          if (requestHost && parsed.host === requestHost) {
            return callback(null, true);
          }
          if (
            parsed.hostname === 'localhost' ||
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname.endsWith('.run.app') ||
            parsed.hostname.endsWith('.googleusercontent.com') ||
            parsed.hostname.endsWith('.google.com')
          ) {
            return callback(null, true);
          }
        } catch {
          // Origen malformado
        }
        if (req.path.startsWith('/public/') || req.path.startsWith('/usability/')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: false,
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })(req, res, next);
  });

  app.use(express.json({ limit: '1mb' }));

  // Rutas API REST
  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/usability', usabilityRouter);

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isTsxDev = process.execArgv.some((arg) => arg.includes('tsx'));
  const isProd =
    fs.existsSync(distDir) &&
    (process.env.NODE_ENV === 'production' ||
      (!isTsxDev && process.env.NODE_ENV !== 'development'));

  if (isProd) {
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RECOLECTA POPAYÁN escuchando en http://0.0.0.0:${port}`);
  });
}

const isEntrypoint =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (!process.env.VITEST && isEntrypoint) {
  startServer().catch((err) => {
    console.error('Error al iniciar el servidor:', err);
    process.exit(1);
  });
}
