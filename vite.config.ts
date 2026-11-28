import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Emite sw.js con la lista completa de archivos del build para funcionar 100% offline. */
function serviceWorker(): Plugin {
  return {
    name: 'feet-under-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).map((f) => `/${f}`);
      const publicFiles = readdirSync('public').map((f) => `/${f}`);
      const precache = ['/', '/index.html', ...publicFiles, ...files.filter((f) => f !== '/index.html')];
      const version = Date.now().toString(36);
      const code = readFileSync('sw-template.js', 'utf-8')
        .replace('__PRECACHE__', JSON.stringify([...new Set(precache)], null, 2))
        .replace('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
