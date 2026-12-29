import { posix } from 'node:path';
import ts from 'typescript';

/**
 * Completes the relative specifiers of a declaration file: `./Button` becomes `./Button.js` or
 * `./Button/index.js`. The sources have no extensions, which `moduleResolution` `node16` and `nodenext`
 * require in an ES module. It also rejects a package that a consumer does not install, such as a bundled
 * one: here it resolves from the devDependencies, and in an app its types would be missing.
 *
 * @param {string} filePath Declaration file, with forward slashes.
 * @param {string} content Its content.
 * @param {{ has: (path: string) => boolean }} files Every declaration file of the build.
 * @param {string[]} packages Dependencies and peer dependencies of the package.
 * @returns {string} The content with complete specifiers.
 * @throws When a specifier leads to none of the files or packages.
 */
export function completeSpecifiers(filePath, content, files, packages) {
  const complete = (specifier) => {
    const target = posix.join(posix.dirname(filePath), specifier);
    if (specifier.endsWith('.js') && files.has(target.replace(/\.js$/, '.d.ts'))) return specifier;
    if (files.has(`${target}.d.ts`)) return `${specifier}.js`;
    if (files.has(posix.join(target, 'index.d.ts'))) return `${specifier}/index.js`;
    throw new Error(`No declaration file for "${specifier}", imported by ${filePath}`);
  };

  let result = '';
  let copied = 0;
  // A scan of the tokens, so the examples in the comments are not specifiers.
  for (const { fileName, pos } of ts.preProcessFile(content, true, true).importedFiles) {
    if (!/^\.\.?(\/|$)/.test(fileName)) {
      if (packages.some((name) => fileName === name || fileName.startsWith(`${name}/`))) continue;
      throw new Error(`"${fileName}", imported by ${filePath}, is not a dependency or a peer dependency`);
    }
    const start = pos + 1; // After the quote
    result += content.slice(copied, start) + complete(fileName);
    copied = start + fileName.length;
  }
  return result + content.slice(copied);
}
