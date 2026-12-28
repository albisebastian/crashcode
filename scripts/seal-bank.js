// Encrypts server/bank/question-bank.json into public/bank.sealed.json with a new random code.
// Run: npm run seal:bank. The code is saved in data/, which Git ignores.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { seal } from '../src/seal.js';

const at = (p) => new URL(`../${p}`, import.meta.url);
const data = JSON.parse(readFileSync(at('server/bank/question-bank.json'), 'utf8'));
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0, O, 1, I or L
const code = Array.from({ length: 16 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
writeFileSync(at('public/bank.sealed.json'), JSON.stringify(await seal(data, code)));
mkdirSync(at('data'), { recursive: true });
writeFileSync(at('data/bank-code.txt'), `CrashCode question bank code\n\n${code.match(/.{4}/g).join('-')}\n\nOpen the Study page, type this code once on each device, and keep this file private.\n`);
console.log('Saved public/bank.sealed.json. The code is in data/bank-code.txt.');
