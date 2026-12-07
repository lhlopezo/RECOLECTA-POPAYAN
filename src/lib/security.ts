import crypto from 'node:crypto';

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32 || /^(REEMPLAZAR|CAMBIAR|CHANGE_ME|YOUR_|TODO)/i.test(secret.trim())) {
    throw new Error('SESSION_SECRET debe configurarse con al menos 32 bytes aleatorios.');
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex, extra] = storedHash.split(':');
  if (!salt || !keyHex || extra !== undefined || !/^[a-f0-9]{128}$/i.test(keyHex)) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const stored = Buffer.from(keyHex, 'hex');
  return stored.length === derived.length && crypto.timingSafeEqual(stored, derived);
}

export interface LocalSessionPayload {
  userId: number;
  uid: string;
  email: string;
  exp: number;
}

export function signLocalSessionToken(payload: Omit<LocalSessionPayload, 'exp'>): string {
  const fullPayload: LocalSessionPayload = { ...payload, exp: Date.now() + SESSION_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  return `local.${encoded}.${sig}`;
}

export function verifyLocalSessionToken(token: string): LocalSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'local') return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;
  let expectedSig: string;
  try { expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url'); }
  catch { return null; }
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as LocalSessionPayload;
    if (!Number.isSafeInteger(parsed.userId) || parsed.userId <= 0) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return null;
    if (typeof parsed.email !== 'string' || !parsed.email || typeof parsed.uid !== 'string' || !parsed.uid) return null;
    return parsed;
  } catch { return null; }
}

export function isSafeHttpUrl(urlValue: string | null | undefined): boolean {
  if (!urlValue || !urlValue.trim()) return true;
  try {
    const parsed = new URL(urlValue.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch { return false; }
}
