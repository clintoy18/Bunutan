import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me';

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
}

export function verifyPassword(pw, stored) {
  const [salt, hash] = (stored || '').split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(pw, salt, 32);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function generatePassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (l/1, o/0)
  return Array.from({ length: 6 }, () => chars[crypto.randomInt(chars.length)]).join('');
}

// Signed cookie: "value.signature" so nobody can fake being someone else.
const sign = (v) => v + '.' + crypto.createHmac('sha256', SECRET).update(v).digest('base64url');
function unsign(signed) {
  if (!signed) return null;
  const i = signed.lastIndexOf('.');
  const v = signed.slice(0, i);
  return i > 0 && safeEqual(sign(v), signed) ? v : null;
}

const opts = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 60 };

export async function setCookie(name, value) {
  (await cookies()).set(name, sign(value), opts);
}
export async function getCookie(name) {
  return unsign((await cookies()).get(name)?.value);
}
export async function clearCookie(name) {
  (await cookies()).delete(name);
}
