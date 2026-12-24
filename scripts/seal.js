// Encrypts the private questions into a file that is safe to publish. Run it yourself: npm run seal
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { seal } from '../src/seal.js';

const { bluLogic, bluMaths, briefing } = await import('../server/bank/private.js').catch(() => { console.error('server/bank/private.js is missing, so there is nothing to seal.'); process.exit(1); });

let quiet = false;
const rl = createInterface({ input: process.stdin, output: new Writable({ write(chunk, _, done) { if (!quiet) process.stdout.write(chunk); done(); } }), terminal: true });
const ask = async (text) => { process.stdout.write(text); quiet = true; const a = await rl.question(''); quiet = false; process.stdout.write('\n'); return a; };

console.log('Choose a passphrase for the public site. Four or more unrelated words work well.\nNothing shows while you type.');
const one = await ask('Passphrase (14 characters or more): ');
const two = one.length >= 14 ? await ask('Type it again: ') : '';
rl.close();
if (one.length < 14) { console.error('Too short. Anyone can download the file and guess, so use at least 14 characters.'); process.exit(1); }
if (one !== two) { console.error('The two did not match. Nothing was saved.'); process.exit(1); }
writeFileSync(new URL('../public/private.sealed.json', import.meta.url), JSON.stringify(await seal({ bluLogic, bluMaths, briefing }, one)));
console.log('Saved public/private.sealed.json. It is encrypted and ready to commit.');
