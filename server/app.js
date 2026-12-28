import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { addBank, addPrivate, build, describe, gradeAll, hasBank, hide, isSecret, makeLesson, makeMock, makePaper, makeRound, privateInfo } from './engine.js';

// The private bank is not in the public repository, so a fresh clone runs without it.
if (existsSync(new URL('./bank/private.js', import.meta.url))) addPrivate(await import('./bank/private.js'));
const bankFile = new URL('./bank/question-bank.json', import.meta.url);
if (existsSync(bankFile)) addBank(JSON.parse(readFileSync(bankFile, 'utf8')));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.wasm': 'application/wasm', '.zip': 'application/zip' };
const SQUASH = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.webmanifest', '.wasm']);
const PYODIDE = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
const PAGE_CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const WORKER_CSP = "default-src 'self'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'"; // runs the learner's own code

const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : []);

function body(req) {
  return new Promise((ok, no) => {
    let size = 0; const parts = [];
    req.on('data', (c) => { size += c.length; if (size > 50_000) { no(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); ok(v && typeof v === 'object' ? v : {}); } catch { no(Object.assign(new Error('Bad JSON'), { status: 400 })); } });
    req.on('error', no);
  });
}

export function createApp({ auth, dist, pyodide }) {
  // Only files listed here can ever be served.
  const files = new Map(walk(dist).map((p) => ['/' + relative(dist, p).replaceAll('\\', '/'), p]));
  for (const f of PYODIDE) files.set(`/pyodide/${f}`, join(pyodide, f));
  const cache = new Map();

  const token = (req) => /(?:^|;\s*)cc_key=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
  const open = (req) => auth.check(token(req));
  // The passcode can only be created from the computer running the server.
  const onThisComputer = (req) => /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for'] && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
  const cookie = (req, v, age) => `cc_key=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;

  const questions = (req, ids) => {
    if (!Array.isArray(ids) || !ids.length || ids.length > 60) throw Object.assign(new Error('Bad question list'), { status: 400 });
    if (ids.some(isSecret) && !open(req)) throw Object.assign(new Error('This round is locked.'), { status: 401 });
    const list = ids.map(build);
    if (list.includes(null)) throw Object.assign(new Error('Unknown question'), { status: 404 });
    return list;
  };

  const api = {
    'GET /api/home': (req) => ({ tracks: describe(false), bank: hasBank() ? 'open' : 'none', private: { configured: auth.configured(), unlocked: open(req), canSetup: onThisComputer(req) } }),
    'GET /api/private': (req) => { if (!open(req) || !privateInfo) throw Object.assign(new Error('Locked'), { status: 401 }); return { briefing: privateInfo, tracks: describe(true) }; },
    'POST /api/round': (req, b) => {
      const secret = b.mock || isSecret(b.track);
      if (secret && (!open(req) || !privateInfo)) throw Object.assign(new Error('This round is locked.'), { status: 401 });
      const round = b.mock ? ([1, 2].includes(b.mock) ? makeMock(b.mock) : null) : b.paper ? makePaper(b.paper) : b.lesson ? makeLesson(b) : makeRound(b);
      if (!round) throw Object.assign(new Error('Unknown round'), { status: 400 });
      return { ...round, questions: questions(req, round.ids).map(hide) };
    },
    'POST /api/questions': (req, b) => ({ questions: questions(req, b.ids).map(hide) }),
    'POST /api/grade': (req, b) => ({
      results: gradeAll(questions(req, b.ids), b.choices),
    }),
    'POST /api/private/setup': (req, b) => (onThisComputer(req) ? auth.setup(b.passcode) : { status: 403, error: 'Set the passcode on the computer that runs CrashCode.' }),
    'POST /api/private/unlock': (req, b) => auth.unlock(b.passcode, req.socket.remoteAddress),
    'POST /api/private/lock': (req) => { auth.lock(token(req)); return { token: '' }; },
  };

  const json = (res, status, data, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(data)); };

  function serve(req, res, path) {
    const file = files.get(path === '/' ? '/index.html' : path);
    if (!file || !existsSync(file)) return json(res, 404, { error: 'Not found' });
    const ext = extname(file), accept = String(req.headers['accept-encoding'] || '');
    const enc = !SQUASH.has(ext) ? '' : ext !== '.wasm' && accept.includes('br') ? 'br' : accept.includes('gzip') ? 'gzip' : '';
    const key = `${file}|${enc}`;
    if (!cache.has(key)) {
      const raw = readFileSync(file);
      cache.set(key, enc === 'br' ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }) : enc === 'gzip' ? gzipSync(raw) : raw);
    }
    const inWorker = path.startsWith('/workers/') || path.startsWith('/pyodide/');
    const out = cache.get(key);
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream', 'Content-Length': out.length, Vary: 'Accept-Encoding',
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : path.startsWith('/pyodide/') ? 'public, max-age=86400' : 'no-cache',
      'Content-Security-Policy': inWorker ? WORKER_CSP : PAGE_CSP, ...(enc && { 'Content-Encoding': enc }),
    });
    res.end(req.method === 'HEAD' ? undefined : out);
  }

  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const { pathname } = new URL(req.url, 'http://x');
      if (!pathname.startsWith('/api/')) return ['GET', 'HEAD'].includes(req.method) ? serve(req, res, pathname) : json(res, 405, { error: 'Not allowed' });
      const run = api[`${req.method} ${pathname}`];
      if (!run) return json(res, 404, { error: 'Not found' });
      if (req.method === 'POST' && !String(req.headers['content-type']).startsWith('application/json')) return json(res, 415, { error: 'Send JSON' });
      const out = run(req, req.method === 'POST' ? await body(req) : {});
      if (out.error) return json(res, out.status, { error: out.error });
      if ('token' in out) return json(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, out.token, out.token ? auth.maxAge : 0) });
      json(res, 200, out);
    } catch (err) {
      if (!err.status) console.error(err);
      if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'Something went wrong on the server.' });
    }
  });
}
