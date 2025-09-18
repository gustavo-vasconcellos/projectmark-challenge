import { defineConfig } from 'vitest/config';
import path from 'path';

const config = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['config.ts', './tests/common/setup.ts'],
    isolate: true,
    sequence: {
      concurrent: false,
    },
    maxConcurrency: 1,
    fileParallelism: false,
  },
  resolve: {
    alias: {
      '@src': path.resolve(__dirname, './src'),
    },
  },
});

export default config;
