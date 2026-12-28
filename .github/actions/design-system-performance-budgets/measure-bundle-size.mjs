import { Buffer } from 'node:buffer';
import console from 'node:console';
import { appendFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const mainDirectory = resolve(root, 'packages/design-system/main');

// vite is a devDependency of the main package: resolve it from there, not from this action.
const viteEntry = createRequire(resolve(mainDirectory, 'package.json')).resolve('vite');
const { minify } = await import(pathToFileURL(viteEntry).href);

const toKb = (bytes) => (bytes / 1024).toFixed(2);

function readRequired(distDirectory, fileName) {
  try {
    return readFileSync(resolve(distDirectory, fileName));
  } catch (error) {
    throw new Error(`Bundle size measurement needs ${fileName} in ${distDirectory}: ${error.message}`, {
      cause: error,
    });
  }
}

async function minifyModule(fileName, source) {
  const result = await minify(fileName, source.toString('utf8'), { sourceType: 'module' });
  if (result.errors.length > 0) {
    throw new Error(`Cannot minify ${fileName}: ${result.errors.map((error) => error.message).join('; ')}`);
  }
  return Buffer.from(result.code, 'utf8');
}

/**
 * Measure the published bundle as consumers receive it after their own minification.
 * The published files are only read; the minified JavaScript exists in memory.
 */
export async function measureBundleSize(distDirectory) {
  const publishedJs = readRequired(distDirectory, 'lufa-ui.mjs');
  const css = readRequired(distDirectory, 'style.css');
  const minifiedJs = await minifyModule('lufa-ui.mjs', publishedJs);

  const totalBytes = minifiedJs.length + css.length;
  const gzipBytes = gzipSync(minifiedJs).length + gzipSync(css).length;

  return {
    js_kb: toKb(minifiedJs.length),
    css_kb: toKb(css.length),
    total_kb: toKb(totalBytes),
    gzip_kb: toKb(gzipBytes),
    published_kb: toKb(publishedJs.length + css.length),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const sizes = await measureBundleSize(resolve(mainDirectory, 'dist'));
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      Object.entries(sizes)
        .map(([key, value]) => `${key}=${value}`)
        .join('\n') + '\n'
    );
  }
  console.log(
    `Minified bundle — JS: ${sizes.js_kb} KB | CSS: ${sizes.css_kb} KB | Total: ${sizes.total_kb} KB | Gzipped: ${sizes.gzip_kb} KB`
  );
  console.log(`Published (JS + CSS as published) — ${sizes.published_kb} KB, information only`);
}
