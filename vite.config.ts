// Vite + Vitest config: relative base so the same build runs on the web and inside Electron.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { watch: { ignored: ['**/out/**', '**/dist/**'] } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
