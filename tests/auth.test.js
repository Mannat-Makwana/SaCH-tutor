import { describe, it, expect } from 'vitest';
import { signToken, verifyToken, hashSecret, verifySecret } from '../api/_lib/auth.js';

const SECRET = 'test-secret-that-is-long-enough-123456';

describe('tokens', () => {
  it('round-trips a payload', () => {
    const t = signToken({ role: 'student', sid: 'abc' }, SECRET, 60, 1000);
    expect(verifyToken(t, SECRET, 2000)).toMatchObject({ role: 'student', sid: 'abc' });
  });
  it('rejects a tampered token', () => {
    const t = signToken({ role: 'student', sid: 'abc' }, SECRET, 60, 1000);
    const [body, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ role: 'teacher', sid: 'abc', exp: 9e12 })).toString('base64url');
    expect(verifyToken(`${forged}.${sig}`, SECRET, 2000)).toBeNull();
    expect(verifyToken(`${body}.x${sig.slice(1)}`, SECRET, 2000)).toBeNull();
  });
  it('rejects an expired token', () => {
    const t = signToken({ role: 'student' }, SECRET, 60, 1000);
    expect(verifyToken(t, SECRET, 1000 + 61000)).toBeNull();
  });
  it('rejects a token signed with another secret', () => {
    const t = signToken({ role: 'student' }, 'another-secret-another-secret-123', 60, 1000);
    expect(verifyToken(t, SECRET, 2000)).toBeNull();
  });
  it('rejects garbage', () => {
    expect(verifyToken('', SECRET)).toBeNull();
    expect(verifyToken('abc', SECRET)).toBeNull();
    expect(verifyToken(null, SECRET)).toBeNull();
  });
});

describe('secrets (PIN / teacher password)', () => {
  it('verifies the right secret', () => {
    const h = hashSecret('4821');
    expect(h.startsWith('scrypt$')).toBe(true);
    expect(verifySecret('4821', h)).toBe(true);
  });
  it('refuses a wrong secret', () => {
    expect(verifySecret('1111', hashSecret('4821'))).toBe(false);
  });
  it('salts every hash differently', () => {
    expect(hashSecret('4821')).not.toBe(hashSecret('4821'));
  });
  it('refuses malformed stored values', () => {
    expect(verifySecret('4821', 'nonsense')).toBe(false);
    expect(verifySecret('4821', null)).toBe(false);
  });
});
