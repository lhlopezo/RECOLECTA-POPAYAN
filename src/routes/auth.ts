import crypto from 'node:crypto';
import { Router } from 'express';
import { signLocalSessionToken } from '../lib/security.ts';

export const authRouter = Router();

authRouter.get('/bootstrap-status', (_req, res) => {
  res.json({ localAdminClaimed: true, passcodeConfigured: true });
});

authRouter.post('/local-login', (req, res) => {
  const configuredUser = process.env.ADMIN_USERNAME || 'admin';
  const configuredPassword = process.env.ADMIN_PASSWORD || 'unad**';
  const username = String(req.body?.username || req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const a = Buffer.from(username, 'utf8');
  const b = Buffer.from(configuredUser, 'utf8');
  const c = Buffer.from(password, 'utf8');
  const d = Buffer.from(configuredPassword, 'utf8');
  const usernameOk = a.length === b.length && crypto.timingSafeEqual(a, b);
  const passwordOk = c.length === d.length && crypto.timingSafeEqual(c, d);
  if (!usernameOk || !passwordOk) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  }
  const token = signLocalSessionToken({ userId: 1, uid: 'recolecta-file-admin', email: configuredUser });
  res.json({
    token,
    user: { id: 1, email: configuredUser, fullName: 'Administrador RECOLECTA', roleName: 'superadmin' },
  });
});

authRouter.get('/me', (_req, res) => {
  res.status(401).json({ error: 'Inicia sesión nuevamente.' });
});
