import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/.next/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/index.ts'],
    },
  },
  resolve: {
    alias: {
      '@repo/shared': path.resolve(__dirname, 'packages/shared/src'),
      '@repo/database': path.resolve(__dirname, 'packages/database/src'),
      '@repo/api-client': path.resolve(__dirname, 'packages/api-client/src'),
      '@repo/i18n': path.resolve(__dirname, 'packages/i18n/src'),
    },
  },
});
