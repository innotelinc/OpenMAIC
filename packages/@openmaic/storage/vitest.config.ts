import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Resolve `@openmaic/storage` self-imports and the `@openmaic/dsl` dependency to
// their package sources, so `pnpm test` is standalone on a clean checkout (no
// `dist` build required). Consumers still resolve via each package's `exports`
// map → `dist` as before.
export default defineConfig({
  resolve: {
    alias: {
      '@openmaic/storage': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      '@openmaic/dsl': fileURLToPath(new URL('../dsl/src/index.ts', import.meta.url)),
    },
  },
  test: {
    // Node env + explicit shims (test/setup.ts) for the few browser globals the
    // backends touch (IndexedDB, URL.createObjectURL, crypto.subtle). The
    // backends take their `Storage` / `IDBFactory` by injection, so tests pass
    // fresh isolated instances rather than leaning on ambient globals.
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.ts'],
    // A PGlite instance boots Postgres from WASM in about a second, and a test
    // that opens two of them can pass the 5 s default before doing any work on
    // a loaded machine.
    testTimeout: 15_000,
    // Every PGlite-backed file loads its own Postgres WASM image (about 1.4 GB
    // at peak). Several at once exhaust the Windows commit limit on an 8 GB
    // machine: the worker dies with STATUS_COMMITMENT_LIMIT (0xC000012D, which
    // a shell reports as exit 127) and the run ends without a summary, and the
    // surviving workers see `unreachable` WASM traps when memory cannot grow.
    // One file at a time keeps the peak to a single image.
    fileParallelism: false,
  },
});
