// Browser replacement for server/lib/password.js: PBKDF2-SHA256 via WebCrypto.
const ITER = 210000;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));

async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: iter }, key, 256));
}

export async function hashPw(pw) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${ITER}$${salt}$${await derive(pw, salt, ITER)}`;
}

export async function checkPw(pw, stored) {
  const [kind, iter, salt, h] = String(stored).split('$');
  if (kind !== 'pbkdf2' || !h) return false;
  const d = await derive(pw, salt, +iter);
  let diff = d.length ^ h.length;
  for (let i = 0; i < Math.min(d.length, h.length); i++) diff |= d.charCodeAt(i) ^ h.charCodeAt(i);
  return diff === 0;
}
