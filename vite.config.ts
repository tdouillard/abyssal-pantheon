// Vite + Vitest config: relative base so the same build runs on the web and inside Electron.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    // Pixi is most of the bundle and changes rarely, so it gets its own cached chunk.
    rolldownOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules/pixi.js') ? 'pixi' : undefined) } },
  },
  server: { watch: { ignored: ['**/out/**', '**/dist/**'] } },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    coverage: { provider: 'v8', include: ['src/**/*.ts'], reporter: ['text-summary', 'lcov'] },
  },
});
