/**
 * Vite config for the Phaser client + separate booth host page.
 * Proxies /api to the Express server so dev stays same-origin (D-007).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        // Keep SSE (/api/booth/events) streaming without buffering.
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            const type = proxyRes.headers['content-type'];
            if (typeof type === 'string' && type.includes('text/event-stream')) {
              proxyRes.headers['cache-control'] = 'no-cache';
              proxyRes.headers['x-accel-buffering'] = 'no';
            }
          });
        },
      },
      '/ws': {
        target: 'ws://127.0.0.1:3000',
        ws: true,
        changeOrigin: true,
      },
    },
    watch: {
      // Windows EBUSY on locked placeholders / static assets under public/.
      ignored: [
        '**/.gitkeep',
        '**/SOURCES.txt',
        '**/public/assets/upgrades/**',
        '**/public/assets/brand/**',
        '**/public/assets/audio/**',
      ],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(root, 'index.html'),
        booth: path.resolve(root, 'booth.html'),
      },
    },
  },
});
