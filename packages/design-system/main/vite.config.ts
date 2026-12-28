import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import reactPlugin from '@vitejs/plugin-react';
import dts from 'unplugin-dts/vite';
import { defineConfig, loadEnv } from 'vite';
import { externalizeDeps } from 'vite-plugin-externalize-deps';

import packageJson from './package.json' with { type: 'json' };
import { completeSpecifiers } from './scripts/declaration-specifiers.mjs';
import { removeStaleFiles } from './scripts/remove-stale-files.mjs';

export default defineConfig(({ command, mode, isPreview }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the
  // `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), '');

  const defaultDefine = {
    __APP_ENV__: JSON.stringify(env.APP_ENV),
  };

  const defaultPlugin = [reactPlugin()];

  // Path aliases for the new component organization structure
  const aliasConfig = {
    '@foundation': resolve(__dirname, './src/foundation'),
    '@content': resolve(__dirname, './src/content'),
    '@interaction': resolve(__dirname, './src/interaction'),
    '@composition': resolve(__dirname, './src/composition'),
    '@utility': resolve(__dirname, './src/utility'),
    '@hooks': resolve(__dirname, './src/hooks'),
    '@utils': resolve(__dirname, './src/utils'),
  };

  const getServeConfig = () => {
    return {
      // dev specific config
      resolve: {
        alias: aliasConfig,
      },
      plugins: [...defaultPlugin],
      define: {
        ...defaultDefine,
      },
    };
  };

  const getPreviewConfig = () => {
    return {
      // preview specific config
      resolve: {
        alias: aliasConfig,
      },
      plugins: [...defaultPlugin],
      define: {
        ...defaultDefine,
      },
    };
  };

  const getBuildConfig = () => {
    const outDir = resolve(__dirname, 'dist');
    let declarationFiles: string[] = [];

    return {
      // build specific config
      resolve: {
        alias: aliasConfig,
      },
      plugins: [
        ...defaultPlugin,
        dts({
          entryRoot: 'src',
          tsconfigPath: './tsconfig.build.json',
          insertTypesEntry: true,
          outDirs: 'dist',
          exclude: ['**/*.test.*'],
          afterBuild: async (files) => {
            declarationFiles = [...files.keys()];
            const packages = Object.keys({ ...packageJson.dependencies, ...packageJson.peerDependencies });
            for (const [filePath, content] of files) {
              if (!filePath.endsWith('.d.ts')) continue;
              await writeFile(filePath, completeSpecifiers(filePath, content, files, packages));
            }
          },
        }),
        {
          // TypeScript 6 reports the side-effect import of a file without types
          name: 'lufa:style-types',
          generateBundle() {
            this.emitFile({ type: 'asset', fileName: 'style.css.d.ts', source: 'export {};\n' });
          },
        },
        {
          // `emptyOutDir` would remove every module at the start of each rebuild of `pnpm dev`, and the
          // servers of Storybook and Docusaurus would then report the missing ones.
          name: 'lufa:remove-stale-files',
          writeBundle: {
            order: 'post',
            handler(_options, bundle) {
              const written = Object.keys(bundle).map((fileName) => resolve(outDir, fileName));
              removeStaleFiles(outDir, new Set([...written, ...declarationFiles.map((file) => resolve(file))]));
            },
          },
        },
        externalizeDeps({
          deps: true,
          devDeps: false, // Bundled, such as lucide-react
          nodeBuiltins: false,
          optionalDeps: false,
          peerDeps: true,
        }),
      ],
      define: {
        ...defaultDefine,
      },
      build: {
        target: 'esnext',
        minify: false,
        sourcemap: true,
        declaration: true,
        cssMinify: true,
        outDir,
        emptyOutDir: false,
        // The text that the licences of the bundled packages require in every copy
        license: { fileName: 'THIRD-PARTY-LICENSES.md' },
        // assetsInlineLimit: isProduction ? 4096 : 0,
        lib: {
          formats: ['es'],
          entry: resolve(__dirname, 'src/index.ts'),
          name: 'LufaDS',
          cssFileName: 'style',
          // The entry keeps its name. The bundled packages leave the folders of the package manager.
          fileName: (_format, name) =>
            `${name === 'index' ? 'lufa-ui' : name.replace(/^.*node_modules\//, 'vendor/')}.mjs`,
        },
        rolldownOptions: {
          // Without the comments that name the file of each module, a path of this machine for the bundled ones
          experimental: { attachDebugInfo: 'none' },
          output: {
            sourcemapPathTransform: (source) => source.replace(/^.*node_modules\//, ''),
            // One file per module: consumers drop the unused ones, thanks to `sideEffects` in package.json,
            // and each file keeps its own 'use client'.
            preserveModules: true,
            preserveModulesRoot: 'src',
            // The documentation is in the .d.ts files. `@__PURE__` lets consumers drop unused components.
            comments: { annotation: true, legal: true, jsdoc: false },
          },
        },
      },
      // rolldownOptions.external is intentionally not set here.
      // externalizeDeps plugin handles externalization
      // via rollupOptions.external (array-based specifier matching), which correctly
      // externalizes CJS packages like react-dom without inlining their source.
    };
  };

  if (command === 'serve') {
    return getServeConfig();
  } else if (isPreview) {
    return getPreviewConfig();
  } else if (command === 'build') {
    return getBuildConfig();
  } else {
    // Oops something wrong should happen
    return {};
  }
});
