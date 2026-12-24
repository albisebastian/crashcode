import { networkInterfaces } from 'node:os';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { createApp } from './app.js';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const lan = process.argv.includes('--lan');
const port = Number(process.env.PORT) || 4173;
const host = process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1');

if (!existsSync(at('../dist/index.html'))) console.log('No build found. Run "npm run build" first.');
createApp({ auth: createAuth(at('../data/passcode.json')), dist: at('../dist'), pyodide: at('../node_modules/pyodide') }).listen(port, host, () => {
  console.log(`CrashCode is running at http://localhost:${port}`);
  if (lan) for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`On your phone (same Wi-Fi): http://${n.address}:${port}`);
});
