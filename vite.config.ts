import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  // Relative by default so dist works at root or any subpath (with hash routing).
  // Override with VITE_BASE=/subpath/ when hosting under a fixed subpath.
  base: process.env.VITE_BASE ?? './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    // Unit tests always run against the deterministic mock, never a developer's .env backend.
    env: { VITE_API_MODE: 'mock' },
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        // LocalStorage needs a real origin; about:blank is opaque.
        url: 'http://localhost/',
      },
    },
    globals: true,
    // Playwright specs live in tests/ and must not be collected by Vitest.
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/**/*.spec.ts'],
    setupFiles: './src/test/setup.ts',
    css: true,
    restoreMocks: true,
  },
});
