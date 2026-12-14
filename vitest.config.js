import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    include: /\.[jt]sx?$/,
    exclude: [],
    loader: 'jsx',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['src/backend/**', 'src/utils/**', 'src/platforms/**', 'src/navigation/**', 'src/screens/**'],
      reporter: ['text', 'lcov'],
    },
  },
});
