import crypto from 'node:crypto';

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 horas

// Clave de firma en memoria si no existe variable de entorno SESSION_SECRET
const fallbackSecret = process.env.ADMIN_SESSION_FALLBACK_SECRET || 'recolecta-popayan-local-session-secret-change-before-publication-2026';

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || fallbackSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export interface LocalSessionPayload {
  userId: number;
  uid: string;
  email: string;
  exp: number;
}

export function signLocalSessionToken(payload: Omit<LocalSessionPayload, 'exp'>): string {
  const fullPayload: LocalSessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `local.${encoded}.${sig}`;
}

export function verifyLocalSessionToken(token: string): LocalSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'local') return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as LocalSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (!parsed.userId || !parsed.email || !parsed.uid) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isSafeHttpUrl(urlValue: string | null | undefined): boolean {
  if (!urlValue || !urlValue.trim()) return true;
  try {
    const parsed = new URL(urlValue.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
