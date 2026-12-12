/// <reference types="node" />
/// <reference types="vitest/config" />

import path from 'node:path';
import { cloudflare } from '@cloudflare/vite-plugin';
import { retendSSG } from 'retend-server/plugin';
import { retend } from 'retend-web/plugins/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { manifest } from './pwa-manifest.ts';

export default defineConfig({
  resolve: {
    alias: { '#': path.resolve(import.meta.dirname, './') },
  },
  worker: { format: 'es' },
  optimizeDeps: {
    // Neither is visible to the dependency scan: dexie is only imported by
    // the database worker, and the hot-reload helper is injected by the
    // retend plugin. Found late, they make the first dev load reload.
    include: ['dexie', 'retend-web/plugins/hmr'],
  },
  plugins: [
    retend(),
    // The welcome screen is the first thing every visitor sees, so it is
    // generated at build time and hydrated in the browser. Every other page
    // depends on data kept on the device, and is rendered on the client.
    retendSSG({
      pages: ['/'],
      routerModulePath: './router.ts',
    }),
    // Builds the Worker (worker/index.ts, wrangler.toml) that serves the app
    // and the notification API. Left out of unit tests, which run in Node.
    ...(process.env.VITEST ? [] : [cloudflare()]),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
      workbox: {
        // The goal catalogue is fetched chunk by chunk on first launch, so
        // it is cached for offline use. Splash screens and app icons are
        // left to the browser.
        globPatterns: ['**/*.{js,css,html,svg,woff2}', 'json/*.json'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__api/],
      },
      manifest,
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
