import { readdirSync, rmdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Removes what an earlier build left in its output: the files that this build did not write, then the
 * folders that are empty.
 *
 * @param {string} directory Output of the build.
 * @param {Set<string>} written Absolute paths of the files of this build.
 */
export function removeStaleFiles(directory, written) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (!entry.isDirectory()) {
      if (!written.has(file)) rmSync(file);
      continue;
    }
    removeStaleFiles(file, written);
    if (readdirSync(file).length === 0) rmdirSync(file);
  }
}
