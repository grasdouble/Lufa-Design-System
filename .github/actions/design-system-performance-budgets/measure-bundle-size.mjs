import { Buffer } from 'node:buffer';
import console from 'node:console';
import { appendFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const mainDirectory = resolve(root, 'packages/design-system/main');

// vite is a devDependency of the main package: resolve it from there, not from this action.
const viteEntry = createRequire(resolve(mainDirectory, 'package.json')).resolve('vite');
const { build } = await import(pathToFileURL(viteEntry).href);

const toKb = (bytes) => (bytes / 1024).toFixed(2);

function readRequired(file) {
  try {
    return readFileSync(file);
  } catch (error) {
    throw new Error(`Bundle size measurement needs ${file}: ${error.message}`, { cause: error });
  }
}

/** Bundles, in memory, an app that contains only `code`, and returns its minified JavaScript. */
async function bundleConsumer(packageDirectory, code, peerDependencies) {
  const entryId = resolve(packageDirectory, 'bundle-size-consumer.js');
  const output = await build({
    root: packageDirectory,
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'bundle-size-consumer',
        resolveId: (id) => (id === entryId ? id : undefined),
        load: (id) => (id === entryId ? code : undefined),
      },
    ],
    build: {
      write: false,
      target: 'esnext',
      minify: true,
      modulePreload: false,
      rolldownOptions: {
        input: entryId,
        // The exports of the entry are what the app uses
        preserveEntrySignatures: 'strict',
        external: (id) => peerDependencies.some((name) => id === name || id.startsWith(`${name}/`)),
        output: { format: 'es' },
      },
    },
  });
  const chunks = output.output.filter(({ type }) => type === 'chunk');
  return Buffer.from(chunks.map((chunk) => chunk.code).join('\n'), 'utf8');
}

/**
 * Measure what consumers download after their own build: once with everything, once with only `Button`.
 * The bundles exist in memory. The published files are only read.
 */
export async function measureBundleSize(packageDirectory) {
  const manifest = JSON.parse(readRequired(resolve(packageDirectory, 'package.json')).toString('utf8'));
  const entry = resolve(packageDirectory, manifest.exports['.'].import);
  readRequired(entry);
  const css = readRequired(resolve(packageDirectory, 'dist/style.css'));

  const bundle = (exported) =>
    bundleConsumer(
      packageDirectory,
      `export ${exported} from ${JSON.stringify(entry)};`,
      Object.keys(manifest.peerDependencies ?? {})
    );
  const js = await bundle('*');
  const buttonJs = await bundle('{ Button }');
  const publishedJsBytes = readdirSync(resolve(packageDirectory, 'dist'), { recursive: true })
    .filter((file) => file.endsWith('.mjs'))
    .reduce((total, file) => total + statSync(resolve(packageDirectory, 'dist', file)).size, 0);

  return {
    js_kb: toKb(js.length),
    css_kb: toKb(css.length),
    total_kb: toKb(js.length + css.length),
    gzip_kb: toKb(gzipSync(js).length + gzipSync(css).length),
    button_js_kb: toKb(buttonJs.length),
    button_gzip_kb: toKb(gzipSync(buttonJs).length),
    published_kb: toKb(publishedJsBytes + css.length),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const sizes = await measureBundleSize(mainDirectory);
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
  console.log(`Only Button — JS: ${sizes.button_js_kb} KB | Gzipped: ${sizes.button_gzip_kb} KB`);
  console.log(`Published (JS + CSS as published) — ${sizes.published_kb} KB, information only`);
}
