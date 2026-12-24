// AES-256-GCM with a key stretched from the passphrase. Used by scripts/seal.js and the browser.
const ROUNDS = 600_000;
const b64 = (b) => btoa(Array.from(new Uint8Array(b), (x) => String.fromCharCode(x)).join(''));
const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function stretch(passphrase, salt, rounds = ROUNDS) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations: rounds }, base, 256));
}
const aes = (key, use) => crypto.subtle.importKey('raw', raw(key), 'AES-GCM', false, [use]);

export async function seal(data, passphrase) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aes(await stretch(passphrase, salt), 'encrypt');
  return { v: 1, rounds: ROUNDS, salt, iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)))) };
}
// Throws when the key is wrong or the file was changed.
export async function unseal(box, key) {
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, await aes(key, 'decrypt'), raw(box.data))));
}
