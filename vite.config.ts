import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Subcarpeta de GitHub Pages: https://eitanbardella.github.io/21-FEET-UNDER/ */
const BASE = '/21-FEET-UNDER/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      base: BASE,
      scope: BASE,
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: '21 Feet Under',
        short_name: '21 Feet Under',
        lang: 'es',
        description: 'Roguelike de cartas basado en Blackjack, en pixel art.',
        start_url: BASE,
        scope: BASE,
        // Sin `orientation`: forzar landscape impide abrir el WebAPK en algunos launchers de Android.
        // El aviso de girar el teléfono queda solo en CSS (@media (orientation: portrait)).
        display: 'standalone',
        background_color: '#121417',
        theme_color: '#121417',
        categories: ['games'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff,woff2,webmanifest}'],
        navigateFallback: `${BASE}index.html`,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
