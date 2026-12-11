// Password hashing (Node version, scrypt). The browser build replaces this file with a WebCrypto version.
import crypto from 'node:crypto';

export async function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(pw, salt, 64, { N: 16384 }).toString('hex')}`;
}

export async function checkPw(pw, stored) {
  const [salt, h] = String(stored).split(':');
  if (!salt || !h) return false;
  const a = Buffer.from(h, 'hex'), b = crypto.scryptSync(pw, salt, 64, { N: 16384 });
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
