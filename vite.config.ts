import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Subcarpeta de GitHub Pages: https://eitanbardella.github.io/21-FEET-UNDER/ */
const BASE = '/21-FEET-UNDER/';

/**
 * Emite sw.js con la lista completa de archivos del build para funcionar 100% offline.
 * Las rutas son relativas a la ubicación de sw.js, así funciona bajo cualquier `base`.
 */
function serviceWorker(): Plugin {
  return {
    name: 'feet-under-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => f !== 'index.html');
      const publicFiles = readdirSync('public');
      const precache = ['./', 'index.html', ...publicFiles, ...files];
      const version = Date.now().toString(36);
      const code = readFileSync('sw-template.js', 'utf-8')
        .replace('__PRECACHE__', JSON.stringify([...new Set(precache)], null, 2))
        .replace('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [react(), tailwindcss(), serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
