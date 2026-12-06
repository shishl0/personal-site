import { defineConfig } from 'vitest/config';

// Test files: tests/content.test.mjs (static), tests/browser.test.mjs (Chrome), tests/a11y.test.mjs (axe-core),
// tests/deployed.test.mjs (only when BASE_URL is set). Files run one after the other: each starts its own static
// server and Chrome, and sequential runs avoid timing noise in the real-browser measurements.
// Vitest overwrites process.env.BASE_URL with the Vite "base" option ("/") inside the test processes, so the address
// given by the user is copied to DEPLOYED_BASE_URL here, in the main process, before that happens.
const given = (process.env.BASE_URL || '').trim();
const DEPLOYED_BASE_URL = /^https?:\/\//i.test(given) ? given : '';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.mjs'],
    environment: 'node',
    env: { DEPLOYED_BASE_URL },
    fileParallelism: false,
    testTimeout: 180_000,
    hookTimeout: 120_000,
  },
});
