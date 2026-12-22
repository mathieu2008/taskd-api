import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    // Unit tests only. The HTTP tests in test/ need a real database: see vitest.e2e.config.ts.
    include: ['src/**/*.spec.ts'],
    // Variables defined before any file is loaded (the config is validated at import time).
    // DATABASE_URL is left out on purpose: unit tests never touch a database.
    env: {
      NODE_ENV: 'test',
      JWT_PUBLIC_KEY: 'a-test-secret-with-at-least-32-characters',
      SESSION_COOKIE_NAME: 'taskd_session',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      // The code that must be covered (not the test files themselves).
      include: ['src/**/*.ts'],
      exclude: [
        'src/main.ts',
        'src/**/*.spec.ts',
        'src/**/*.module.ts',
        'src/**/dto/**',
        'src/**/*.query.ts',
        'src/**/*.repository.ts', // SQL: covered by the e2e tests with a real PostgreSQL
        'src/config/**',
      ],
      thresholds: { lines: 80, branches: 75, functions: 80 },
    },
  },
});
