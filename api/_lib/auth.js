import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Signed tokens: base64url(JSON payload) + "." + HMAC-SHA256 signature.
export function signToken(payload, secret, ttlSeconds, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: now + ttlSeconds * 1000 })).toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

// Salted scrypt hash for PINs and teacher passwords: "scrypt$<salt>$<hash>".
export function hashSecret(secret) {
  const salt = randomBytes(16).toString('base64url');
  const hash = scryptSync(String(secret), salt, 32).toString('base64url');
  return `scrypt$${salt}$${hash}`;
}

export function verifySecret(secret, stored) {
  if (typeof stored !== 'string') return false;
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const got = scryptSync(String(secret), salt, want.length || 32);
  return want.length === got.length && timingSafeEqual(want, got);
}

export function bearer(req) {
  const h = req.headers?.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}
