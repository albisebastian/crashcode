import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const HOURS_12 = 12 * 3600;
const seal = (code, salt = randomBytes(16).toString('hex')) => ({ salt, hash: scryptSync(code, salt, 32).toString('hex') });

// Only a salted hash of the passcode is stored, so nobody can read it back.
export function createAuth(file, envCode = process.env.CRASHCODE_PASSCODE) {
  let saved = envCode ? seal(envCode) : existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const sessions = new Map(), fails = new Map();

  const open = () => { const t = randomBytes(32).toString('hex'); sessions.set(t, Date.now() + HOURS_12 * 1000); return t; };
  return {
    configured: () => !!saved,
    check: (token) => { const until = sessions.get(token); if (!until) return false; if (until < Date.now()) { sessions.delete(token); return false; } return true; },
    setup(code) {
      if (saved) return { status: 409, error: 'A passcode is already set.' };
      if (typeof code !== 'string' || code.length < 6 || code.length > 100) return { status: 400, error: 'Use 6 to 100 characters.' };
      saved = seal(code);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(saved), { mode: 0o600 });
      return { token: open() };
    },
    unlock(code, who) {
      if (!saved) return { status: 409, error: 'No passcode is set yet.' };
      const f = fails.get(who) || { n: 0, until: 0 };
      if (f.until > Date.now()) return { status: 429, error: `Too many tries. Wait ${Math.ceil((f.until - Date.now()) / 1000)} seconds.` };
      const ok = typeof code === 'string' && code.length <= 100 && timingSafeEqual(Buffer.from(seal(code, saved.salt).hash, 'hex'), Buffer.from(saved.hash, 'hex'));
      if (ok) { fails.delete(who); return { token: open() }; }
      f.n += 1;
      if (f.n >= 5) { f.n = 0; f.until = Date.now() + 60_000; }
      fails.set(who, f);
      return { status: 401, error: 'That passcode is not right.' };
    },
    lock: (token) => sessions.delete(token),
    maxAge: HOURS_12,
  };
}
