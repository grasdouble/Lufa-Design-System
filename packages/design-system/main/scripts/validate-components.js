#!/usr/bin/env node

/**
 * Component validator
 *
 * Checks the components and stylesheets of the design system:
 * - props: every prop of an exported component has a JSDoc description;
 * - accessibility: every exported component documents its accessibility contract;
 * - styles: no hard-coded color, dimension, duration, font weight or breakpoint, and no primitive or core token;
 * - client: `'use client'` is in every file that needs the client, and in no other;
 * - types: the props type of a component is exported (warning).
 *
 * Usage: node scripts/validate-components.js [--dir <path>] [--strict]
 *
 * Options:
 *   --dir <path>   Directory to scan instead of `src`
 *   --strict       Treat warnings as errors
 *
 * Accepted values, each with its reason: validate-components/exceptions.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { exceptions } from './validate-components/exceptions.mjs';
import { PACKAGE_ROOT, validate } from './validate-components/index.mjs';

function fail(message) {
  console.error(`❌ ${message}`);
  process.exit(1);
}

function readOptions() {
  try {
    // `pnpm run <script> -- --strict` passes the separator too.
    const args = process.argv.slice(2).filter((arg) => arg !== '--');
    return parseArgs({ args, options: { dir: { type: 'string' }, strict: { type: 'boolean' } } }).values;
  } catch (error) {
    return fail(error.message);
  }
}

function printFindings(title, findings) {
  if (findings.length === 0) return;
  console.log(`\n━━━ ${title} (${findings.length}) ━━━`);
  for (const [rule, group] of Object.entries(Object.groupBy(findings, (finding) => finding.rule))) {
    console.log(`\n${rule} (${group.length})`);
    for (const { file, line, property, message } of group) {
      console.log(`  ${file}:${line}  ${property ? `${property}: ` : ''}${message}`);
    }
  }
}

const { dir = path.join(PACKAGE_ROOT, 'src'), strict = false } = readOptions();
if (!fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()) fail(`Directory not found: ${dir}`);

const { errors, warnings, fileCount } = validate({ dir, exceptions });
if (fileCount === 0) fail(`No component or stylesheet found in ${dir}`);

printFindings('ERRORS', errors);
printFindings(strict ? 'WARNINGS, treated as errors' : 'WARNINGS', warnings);
console.log(`\n${fileCount} files checked: ${errors.length} errors, ${warnings.length} warnings.`);

process.exitCode = errors.length > 0 || (strict && warnings.length > 0) ? 1 : 0;
