/**
 * Builds `dist/bundle.mjs`, the whole package in one file, from the output of `vite build`.
 *
 * It is for a browser without a bundler: a CDN that serves only the paths of `exports` cannot serve the
 * modules that `lufa-ui.mjs` imports. Such a CDN finds this file through the `cdn` condition of `exports`.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build, createLogger } from 'vite';

const dist = resolve(import.meta.dirname, '../dist');

// The licences ask for their text in every copy, and a CDN serves this file alone
const licences = readFileSync(resolve(dist, 'THIRD-PARTY-LICENSES.md'), 'utf8').trim();

const fail = (message) => {
  throw new Error(`Unexpected warning: ${message}`);
};

await build({
  configFile: false,
  envDir: false,
  publicDir: false,
  logLevel: 'warn',
  customLogger: { ...createLogger('warn'), warn: fail, warnOnce: fail },
  build: {
    target: 'esnext',
    outDir: dist,
    emptyOutDir: false,
    lib: { entry: resolve(dist, 'lufa-ui.mjs'), formats: ['es'], fileName: () => 'bundle.mjs' },
    rolldownOptions: {
      // `lufa-ui.mjs` already contains the packages to bundle: what is left comes from the import map
      external: /^[^./]/,
      onLog(level, log, defaultHandler) {
        // One file cannot keep the 'use client' of each module, and a browser does not read it
        if (log.code !== 'MODULE_LEVEL_DIRECTIVE') defaultHandler(level, log);
      },
      output: {
        banner: `/*!\n${licences}\n*/`,
        // No bundler does it after this build
        minify: true,
        comments: { annotation: false, legal: true, jsdoc: false },
      },
    },
  },
});
