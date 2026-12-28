import fs from 'node:fs';
import path from 'node:path';

import { checkComponents } from './check-components.mjs';
import { checkStylesheet } from './check-stylesheet.mjs';

export const PACKAGE_ROOT = path.resolve(import.meta.dirname, '../..');

const EXCEPTIONS_FILE = path.join(import.meta.dirname, 'exceptions.mjs');
const SKIPPED_DIRECTORY = /^(?:node_modules|__(?:type-)?tests__)$/;
const SKIPPED_FILE = /\.(?:test|spec|stories)\.tsx?$|\.d\.ts$/;

function findFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRECTORY.test(entry.name) ? [] : findFiles(file);
    return /\.(?:css|tsx?)$/.test(entry.name) && !SKIPPED_FILE.test(entry.name) ? [file] : [];
  });
}

const isInside = (directory, file) => !path.relative(directory, file).startsWith('..');

/** Removes the findings covered by an exception, and adds one for each exception that is not valid or not used. */
function applyExceptions(findings, exceptions, directory) {
  const remaining = new Set(findings);
  const problems = [];
  const report = (rule, exception, message) =>
    problems.push({ file: EXCEPTIONS_FILE, line: 1, rule, value: JSON.stringify(exception), message });

  for (const exception of exceptions) {
    const { file, property, value, reason } = exception;
    if (![file, property, value, reason].every((field) => typeof field === 'string' && field.trim())) {
      report('INVALID_EXCEPTION', exception, 'An exception needs a file, a property, a value and a reason.');
      continue;
    }
    const target = path.resolve(PACKAGE_ROOT, file);
    if (!isInside(directory, target)) continue;

    const covered = [...remaining].filter(
      (finding) => finding.file === target && finding.property === property && finding.value === value
    );
    if (covered.length === 0) {
      report('UNUSED_EXCEPTION', exception, `No finding needs the exception for "${value}" in ${property} of ${file}.`);
    }
    for (const finding of covered) remaining.delete(finding);
  }
  return [...remaining, ...problems];
}

/** Validates every component and stylesheet under `dir`. File paths in findings start at the package root. */
export function validate({ dir, exceptions }) {
  const directory = path.resolve(dir);
  const files = findFiles(directory);
  const stylesheets = files.filter((file) => file.endsWith('.css'));
  const sources = files.filter((file) => !file.endsWith('.css'));

  const { errors, warnings } = sources.length > 0 ? checkComponents(directory, sources) : { errors: [], warnings: [] };
  const findings = [...errors, ...stylesheets.flatMap(checkStylesheet)];
  const relative = (finding) => ({
    ...finding,
    file: path.relative(PACKAGE_ROOT, finding.file).split(path.sep).join('/'),
  });

  return {
    errors: applyExceptions(findings, exceptions, directory).map(relative),
    warnings: warnings.map(relative),
    fileCount: files.length,
  };
}
