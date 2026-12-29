import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import postcss from 'postcss';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const { generateCSSFile } = require('../generate-utilities.cjs');

const LEAF_MARKER = /\/\*@(\d+)\*\//;

function findConfig(cssFile) {
  const directory = path.dirname(cssFile);
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.utilities.config.cjs'))
    .map((name) => path.join(directory, name))
    .find((config) => require(config).outputFile === path.basename(cssFile));
}

/**
 * Copies a config with a numbered comment after each CSS value, so the generator itself
 * tells which value of the config each declaration comes from.
 */
function markValues(config) {
  const leaves = [];
  const mark = (value, keys) => {
    if (value === undefined) return undefined;
    if (Array.isArray(value)) return value.map((item, index) => mark(item, [...keys, index]));
    if (typeof value === 'object') return markEach(value, keys);
    return `${value}/*@${leaves.push({ keys, value: String(value) }) - 1}*/`;
  };
  const markEach = (object, keys, markItem = mark) =>
    Object.fromEntries(Object.entries(object).map(([key, value]) => [key, markItem(value, [...keys, key])]));
  const markFields = (list, name, fields) =>
    list?.map((item, index) => ({
      ...item,
      ...Object.fromEntries(fields.map((field) => [field, mark(item[field], [name, index, field])])),
    }));

  const marked = {
    ...config,
    base: mark(config.base, ['base']),
    utilities: markEach(config.utilities ?? {}, ['utilities'], (utility, keys) => ({
      ...utility,
      values: mark(utility.values, [...keys, 'values']),
    })),
    custom: mark(config.custom, ['custom']),
    compounds: markFields(config.compounds, 'compounds', ['properties', 'states']),
    selectors: markFields(config.selectors, 'selectors', ['properties']),
    keyframes: markFields(config.keyframes, 'keyframes', ['steps']),
  };
  return { marked, leaves };
}

/** Identifies a declaration by its property and ancestors, whatever the formatting. */
function declarationKey(declaration) {
  const parts = [declaration.prop];
  for (let parent = declaration.parent; parent && parent.type !== 'root'; parent = parent.parent) {
    parts.push(parent.selector ?? `@${parent.name} ${parent.params}`);
  }
  return parts.join('|').replace(/["']/g, '"').replace(/\s+/g, ' ');
}

/** Follows keys into the object literal of `module.exports`, as far as it is written out. */
function createLineFinder(configFile) {
  const source = ts.createSourceFile(configFile, fs.readFileSync(configFile, 'utf8'), ts.ScriptTarget.Latest, true);
  const exported = source.statements
    .filter((statement) => ts.isExpressionStatement(statement) && ts.isBinaryExpression(statement.expression))
    .map(({ expression }) => expression)
    .find(({ left }) => left.getText() === 'module.exports').right;

  const child = (node, key) => {
    if (ts.isArrayLiteralExpression(node)) return node.elements[key];
    if (!ts.isObjectLiteralExpression(node)) return undefined;
    return node.properties.find((property) => property.name?.text === String(key))?.initializer;
  };

  return (keys) => {
    let node = exported;
    for (const key of keys) {
      const next = child(node, key);
      if (!next) break;
      node = next;
    }
    return source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  };
}

/**
 * Returns a function giving the config location of a literal found in a generated stylesheet.
 * It gives nothing for a handwritten stylesheet, or when the config does not contain the literal:
 * the stylesheet was then edited by hand or not regenerated.
 */
export function createSourceLocator(cssFile) {
  const configFile = findConfig(cssFile);
  if (!configFile) return () => undefined;

  const { marked, leaves } = markValues(require(configFile));
  const leavesByKey = new Map();
  postcss.parse(generateCSSFile(marked)).walkDecls((declaration) => {
    const marker = LEAF_MARKER.exec(declaration.toString());
    if (!marker) return; // Written by the generator itself, not by the config.
    const key = declarationKey(declaration);
    const leaf = leaves[marker[1]];
    leavesByKey.set(key, [...(leavesByKey.get(key) ?? []), leaf]);
  });
  const lineOf = createLineFinder(configFile);

  return (declaration, literal) => {
    const leaf = leavesByKey.get(declarationKey(declaration))?.find(({ value }) => value.includes(literal));
    return leaf && { file: configFile, line: lineOf(leaf.keys) };
  };
}
