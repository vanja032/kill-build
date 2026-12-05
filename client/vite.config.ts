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
      },
    },
    watch: {
      // Windows EBUSY on locked placeholders / static brand SVGs under public/assets.
      ignored: ['**/.gitkeep', '**/SOURCES.txt', '**/public/assets/upgrades/**'],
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
