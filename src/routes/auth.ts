import crypto from 'node:crypto';
import { Router } from 'express';
import { signLocalSessionToken } from '../lib/security.ts';
import { createRateLimiter } from '../middleware/rate-limit.ts';

export const authRouter = Router();

const loginRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Demasiados intentos de acceso. Intenta nuevamente en 15 minutos.',
});

function configuredAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const valid =
    Boolean(username) &&
    Boolean(password) &&
    password!.length >= 14 &&
    !/^((REEMPLAZAR|CAMBIAR|CHANGE_ME|YOUR_|TODO))/i.test(password!.trim());
  return valid ? { username: username!, password: password! } : null;
}

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a, 'utf8');
  const bBuffer = Buffer.from(b, 'utf8');
  return aBuffer.length === bBuffer.length && crypto.timingSafeEqual(aBuffer, bBuffer);
}

authRouter.get('/bootstrap-status', (_req, res) => {
  const admin = configuredAdmin();
  const secret = process.env.SESSION_SECRET;
  const passcodeConfigured = Boolean(admin && secret && Buffer.byteLength(secret, 'utf8') >= 32 && !/^(REEMPLAZAR|CAMBIAR|CHANGE_ME|YOUR_|TODO)/i.test(secret.trim()));
  return res.json({ localAdminClaimed: true, passcodeConfigured });
});

authRouter.post('/local-login', loginRateLimit, (req, res) => {
  const admin = configuredAdmin();
  const secret = process.env.SESSION_SECRET;
  if (!admin || !secret || Buffer.byteLength(secret, 'utf8') < 32 || /^(REEMPLAZAR|CAMBIAR|CHANGE_ME|YOUR_|TODO)/i.test(secret.trim())) {
    return res.status(503).json({
      error: 'El acceso administrativo no está configurado de forma segura en el servidor.',
    });
  }

  const username = typeof req.body?.username === 'string'
    ? req.body.username.trim()
    : typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (username.length > 120 || password.length > 128 || !username || !password) {
    return res.status(400).json({ error: 'Credenciales inválidas.' });
  }

  if (!safeEqual(username, admin.username) || !safeEqual(password, admin.password)) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  }

  try {
    const token = signLocalSessionToken({
      userId: 1,
      uid: 'env-admin',
      email: admin.username,
    });
    return res.json({
      token,
      user: {
        id: 1,
        email: admin.username,
        fullName: 'Administrador RECOLECTA',
        roleName: 'superadmin',
      },
    });
  } catch {
    return res.status(503).json({ error: 'No fue posible iniciar una sesión segura.' });
  }
});

authRouter.get('/me', (_req, res) => {
  return res.status(401).json({ error: 'Inicia sesión nuevamente.' });
});
