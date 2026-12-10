import 'dotenv/config';
import { register } from 'tsx/esm/api';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Permite importar los mÃƒÂ³dulos TypeScript del backend desde este punto de entrada JavaScript.
register();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const port = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');

async function startServer() {
  // Cargar las rutas despuÃƒÂ©s de registrar el soporte TypeScript y de leer .env.
  const [
    { adminRouter },
    { authRouter },
    { publicRouter },
    { usabilityRouter },
  ] = await Promise.all([
    import('./src/routes/admin.ts'),
    import('./src/routes/auth.ts'),
    import('./src/routes/public.ts'),
    import('./src/routes/usability.ts'),
  ]);

  const app = express();
  app.set('trust proxy', 1);

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self)');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    }
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use('/api', cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      if (configuredOrigins.includes(origin)) {
        return callback(null, true);
      }

      if (process.env.APP_URL && origin === process.env.APP_URL) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: false,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }));

  app.use(express.json({ limit: '1mb', inflate: false }));

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      application: 'RECOLECTA POPAYÃƒÂN',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/usability', usabilityRouter);


  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('La compilaciÃ³n no generÃ³ dist/index.html.');
  }

  app.use(express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));

  // Sintaxis compatible con Express 4.x.
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(distDir, 'index.html'));
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`RECOLECTA POPAYÃƒÂN disponible en el puerto ${port}`);
  });
}

startServer().catch((error) => {
  console.error('No fue posible iniciar RECOLECTA POPAYÃƒÂN:', error);
  process.exit(1);
});


