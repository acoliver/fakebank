import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'test/**',
        '**/*.d.ts',
        '**/*.config.ts',
        '**/index.ts'
      ]
    }
  },
  resolve: {
    alias: {
      '@client': resolve(__dirname, './src/client'),
      '@controllers': resolve(__dirname, './src/controllers'),
      '@services': resolve(__dirname, './src/services'),
      '@models': resolve(__dirname, './src/models'),
      '@middleware': resolve(__dirname, './src/middleware'),
      '@types': resolve(__dirname, './src/types/index'),
      '@utils': resolve(__dirname, './src/utils'),
      '@database': resolve(__dirname, './src/database'),
      '@app': resolve(__dirname, './src/app')
    }
  }
});
