import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// End-to-end tests: they write in a real database.
// Never run them on a database that holds useful data.
// Usage: DATABASE_URL=postgresql://user:password@localhost:55432/taskd_test pnpm test:e2e
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.spec.ts'],
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      JWT_PUBLIC_KEY: 'a-test-secret-with-at-least-32-characters',
      SESSION_COOKIE_NAME: 'taskd_session',
    },
  },
});
