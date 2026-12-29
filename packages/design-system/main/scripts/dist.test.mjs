import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

import { findDirective } from './validate-components/check-client-directive.mjs';

// Checks the built package. Run `pnpm build` first.
const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const ENTRY = path.join(DIST, 'lufa-ui.mjs');
const NAME = '@grasdouble/lufa_design-system';

const listFiles = (extension) =>
  readdirSync(DIST, { recursive: true })
    .filter((file) => file.endsWith(extension))
    .map((file) => path.join(DIST, file));
const relative = (file) => path.relative(DIST, file).split(path.sep).join('/');
const hasDirective = (file) =>
  Boolean(findDirective(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)));

/** The source of a built file, or undefined: the bundled packages and the class maps have none. */
const findSource = (file, extension) =>
  ['.ts', '.tsx']
    .map((candidate) => path.join(ROOT, 'src', relative(file).slice(0, -extension.length) + candidate))
    .find((candidate) => existsSync(candidate));

test('each source with a client directive is a module that starts with it, and no other module does', () => {
  const sources = readdirSync(path.join(ROOT, 'src'), { recursive: true })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$|\.d\.ts$/.test(file))
    .filter((file) => hasDirective(path.join(ROOT, 'src', file)))
    .map((file) =>
      file
        .split(path.sep)
        .join('/')
        .replace(/\.tsx?$/, '.mjs')
    );

  const modules = listFiles('.mjs').filter(hasDirective).map(relative);

  assert.notEqual(sources.length, 0);
  // The bundled packages keep their own directives
  assert.deepEqual(modules.filter((file) => !file.startsWith('vendor/')).sort(), sources.sort());
});

test('the entry leads to every module, so none is left from an earlier build', () => {
  const reached = new Set();
  const visit = (file) => {
    if (reached.has(file)) return;
    reached.add(file);
    for (const { fileName } of ts.preProcessFile(readFileSync(file, 'utf8'), true, true).importedFiles) {
      if (fileName.startsWith('.')) visit(path.resolve(path.dirname(file), fileName));
    }
  };
  visit(ENTRY);
  // `bundle.mjs` is an entry of its own, that no module imports
  reached.add(path.join(DIST, 'bundle.mjs'));
  assert.deepEqual(
    listFiles('.mjs')
      .filter((file) => !reached.has(file))
      .map(relative),
    []
  );
  assert.deepEqual(
    listFiles('.mjs.map')
      .filter((file) => !reached.has(file.slice(0, -4)))
      .map(relative),
    []
  );
});

test('each declaration file has a source', () => {
  const generated = ['style.css.d.ts', 'src/index.d.ts'];
  const orphans = listFiles('.d.ts').filter((file) => !findSource(file, '.d.ts'));
  assert.deepEqual(orphans.map(relative).sort(), generated.sort());
});

test('the bundled packages are in vendor, without the folders of the package manager', () => {
  const files = readdirSync(DIST, { recursive: true });
  assert.deepEqual(
    files.filter((file) => file.includes('node_modules')),
    []
  );
  assert.ok(files.some((file) => /^vendor[\\/]lucide-react[\\/]/.test(file)));
});

const readConditions = () => JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).exports['.'];

/** The published single file, found through `exports`, as a CDN does. */
const findBundle = () => {
  const { cdn } = readConditions();
  assert.ok(cdn, 'exports["."] has no "cdn" condition');
  return path.join(ROOT, cdn);
};
const readBundle = () => readFileSync(findBundle(), 'utf8');

test('a CDN finds the bundle before the entry, because it takes the first condition it knows', () => {
  assert.deepEqual(Object.keys(readConditions()), ['types', 'cdn', 'import', 'default']);
});

test('without the `cdn` condition, the package name leads to the entry', () => {
  assert.equal(import.meta.resolve(NAME), pathToFileURL(ENTRY).href);
});

test('the bundle exports the same names as the entry', async () => {
  const [entry, bundle] = await Promise.all([import(NAME), import(pathToFileURL(findBundle()).href)]);
  assert.deepEqual(Object.keys(bundle).sort(), Object.keys(entry).sort());
});

test('the bundle runs in a browser with only react and clsx in the import map', () => {
  // The minifier renames the local names, so one of these can only be the global of Node
  const nodeGlobals = ['Buffer', '__dirname', '__filename', 'exports', 'global', 'module', 'process', 'require'];
  const imported = [];
  const unsupported = [];
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      imported.push(node.moduleSpecifier.text);
    }
    if (node.kind === ts.SyntaxKind.ImportKeyword && ts.isCallExpression(node.parent)) unsupported.push('import()');
    // `name` is the key in `object.key` and `{ key: value }`
    if (ts.isIdentifier(node) && nodeGlobals.includes(node.text) && node.parent.name !== node) {
      unsupported.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('bundle.mjs', readBundle(), ts.ScriptTarget.Latest, true));

  assert.deepEqual([...new Set(imported)].sort(), ['clsx', 'react', 'react-dom', 'react/jsx-runtime']);
  assert.deepEqual(unsupported, []);
});

test('the bundle contains the licence of the icons, because a CDN serves it alone', () => {
  const licence = readFileSync(path.join(ROOT, 'node_modules/lucide-react/LICENSE'), 'utf8').trim();
  assert.ok(readBundle().includes(licence), 'the text of lucide-react/LICENSE is not in the bundle');
});
