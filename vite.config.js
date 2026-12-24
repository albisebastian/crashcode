import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const server = 'http://localhost:4173';

// Without a server, the Python runtime has to ship with the site.
const shipPython = {
  name: 'ship-python',
  writeBundle({ dir }) {
    mkdirSync(`${dir}/pyodide`, { recursive: true });
    for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) copyFileSync(`node_modules/pyodide/${f}`, `${dir}/pyodide/${f}`);
  },
};

export default defineConfig(({ mode }) => ({
  base: './', // works at the root or in a folder such as /crashcode/
  plugins: [react(), tailwindcss(), mode === 'pages' && shipPython],
  server: { proxy: { '/api': server, '/pyodide': server } },
  build: { target: 'es2022', outDir: mode === 'pages' ? 'dist-pages' : 'dist' },
}));
