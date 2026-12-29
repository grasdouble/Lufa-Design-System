# Lufa Design System - Build Configuration Documentation

Internal guide to the build of the design system packages. The exact versions of the tools are in the `package.json` of each package, and those of pnpm and Node.js are in `.tool-versions`.

---

## Table of Contents

1. [Overview](#overview)
2. [Package Build Systems](#package-build-systems)
   - [Main Package (Components)](#main-package-components)
   - [Tokens Package](#tokens-package)
   - [Themes Package](#themes-package)
   - [Storybook Package](#storybook-package)
   - [Docusaurus Package](#docusaurus-package)
   - [CLI Package](#cli-package)
   - [Playwright Package](#playwright-package)
3. [Build Pipeline](#build-pipeline)
4. [Output Formats](#output-formats)
5. [Optimization Strategies](#optimization-strategies)
6. [Development vs Production](#development-vs-production)
7. [Build Scripts Reference](#build-scripts-reference)
8. [Troubleshooting](#troubleshooting)
9. [Future Optimization Opportunities](#future-optimization-opportunities)
10. [Summary](#summary)

---

## Overview

The design system has 7 packages in `packages/design-system/`. Each one has its own tools:

| Package        | Build Tool               | Output                                  | Purpose                          |
| -------------- | ------------------------ | --------------------------------------- | -------------------------------- |
| **tokens**     | Style Dictionary 5       | CSS variables, JSON (values + metadata) | Token transformation pipeline    |
| **themes**     | Copy script (`tsx`)      | One CSS file per theme                  | Theme variants                   |
| **main**       | Vite 8 (Library mode)    | ES modules, CSS, TypeScript types       | Component library                |
| **storybook**  | Storybook 10 + Vite      | Static HTML site                        | Interactive documentation        |
| **docusaurus** | Docusaurus 3 + Rspack    | Static HTML site                        | Documentation site               |
| **cli**        | TypeScript               | JavaScript modules                      | Theme validation                 |
| **playwright** | Playwright CT, with Vite | None (test reports and snapshots)       | Component testing infrastructure |

### Build Order Dependency

`pnpm ds:all:build` builds five packages in this order:

```
tokens (Style Dictionary)
  ↓
themes (copy script)
  ↓
main (Vite Library)
  ↓
storybook (Storybook + Vite)
  ↓
docusaurus (Docusaurus)
```

- **main needs tokens**: `src/style.css` imports `tokens.css`, so `dist/style.css` contains the token variables
- **storybook and docusaurus need tokens, themes and main**: they import these packages through their `exports`, which point to `dist/`
- **playwright needs main**: the tests import the built package. They do not need a build of Storybook or Docusaurus
- **cli is not part of `ds:all:build`**: build it with `pnpm ds:cli:build`. The `validate:theme:*` scripts of `themes` run the built CLI, which reads the built tokens

---

## Package Build Systems

### Main Package (Components)

**Location:** `packages/design-system/main/`  
**Build Tool:** Vite 8 with React plugin  
**Config File:** `vite.config.ts`

#### Build Modes

`vite.config.ts` returns a different configuration for each Vite command:

1. **`build`** - Library build. `pnpm build` and `pnpm dev` (`vite build --watch`) both use it
2. **`serve`** - Development server and `vite preview`: only the React plugin, the aliases and `define`. No script starts the development server

#### Library Build Configuration

```typescript
// vite.config.ts - Build Mode
{
  build: {
    target: 'esnext',
    minify: false,           // ❌ JavaScript is not minified (consumers handle this)
    sourcemap: true,         // ✅ Source maps for debugging
    cssMinify: true,
    outDir: 'dist',
    emptyOutDir: false,      // scripts/remove-stale-files.mjs removes the old files after each build
    lib: {
      formats: ['es'],       // ESM only (modern bundlers)
      entry: 'src/index.ts',
      name: 'LufaDS',
      cssFileName: 'style',  // → dist/style.css
      fileName: …            // entry → dist/lufa-ui.mjs, bundled packages → dist/vendor/
    },
    rolldownOptions: {
      output: { preserveModules: true, preserveModulesRoot: 'src' }  // one file per module
    }
  }
}
```

`scripts/build-bundle.mjs` then builds `dist/bundle.mjs` from `dist/lufa-ui.mjs`: the whole package in one minified file, for a browser without a bundler.

**Key Design Decisions:**

- **No JavaScript minification, except `bundle.mjs`**: Allows consumers to optimize with their own build tools. Nothing processes `bundle.mjs` after this build
- **A separate `bundle.mjs`, behind the `cdn` condition**: a CDN that serves only the paths of `exports` cannot serve the modules that `lufa-ui.mjs` imports. If it reads the `cdn` condition, it serves `bundle.mjs` at the package URL. The condition comes before `import` and `default`, because the first one that the CDN knows wins. Bundlers, Node.js and TypeScript ignore it and keep the split entry. A CDN that serves files by their place in the package uses `/dist/bundle.mjs`. The file imports only `react`, `react-dom`, `react/jsx-runtime` and `clsx`, starts with the licences of the bundled packages, and any unexpected warning fails its build
- **ESM only**: Modern format, works with Vite/Webpack/Rollup
- **One file per module, with `sideEffects: ["**/*.css"]`**: consumers drop the components they do not import. Neither works alone: `forwardRef()` calls and `displayName` assignments keep every component of a single file. `sideEffects: false` would make webpack drop `style.css`
- **`'use client'` in the sources**: each file that uses a hook, a context or its own event handler starts with the directive, and the build keeps it in the module. `pnpm validate:components` reports a missing or a useless one. The other components stay usable in React Server Components
- **No emptied output**: `pnpm dev` replaces the files in place, because Storybook and Docusaurus report the modules that are missing during a rebuild
- **Sourcemaps enabled**: Better debugging experience for developers
- **Single CSS file**: `dist/style.css` contains the token variables and all component styles, minified

#### TypeScript Type Generation

**Plugin:** `unplugin-dts/vite`, configured in `vite.config.ts` with `tsconfig.build.json`

The types are emitted per source file, keeping the file structure: the entry is `dist/src/index.d.ts`, and each component's `.d.ts` sits in its category folder under `dist/<category>/<Component>/`. Declaration maps are not emitted. An `afterBuild` hook rewrites each relative import in the `.d.ts` files to a complete specifier (`./Button` becomes `./Button.js` or `./Button/index.js`) through `scripts/declaration-specifiers.mjs`. Consumers using `node16` or `nodenext` need this. The hook also fails the build when a declaration imports a package that is neither a dependency nor a peer dependency.

**Output:** `dist/src/index.d.ts` (the `types` entry) + one `.d.ts` per module, and `dist/style.css.d.ts`, an empty declaration for the CSS side-effect import (TypeScript 6 requires one)

#### Dependency Externalization

**Plugin:** `vite-plugin-externalize-deps`, configured in `vite.config.ts`

Runtime `dependencies` and `peerDependencies` (React) are externalized. `devDependencies` are bundled, because the build leaves them out of the consumer's install. `lucide-react` is a devDependency of `main`, so its code is copied into `dist/vendor/` and it is not a dependency a consumer installs. The package therefore has no `except` list and no separate `rollupOptions.external` override.

#### Pre-Build Step: Utility Class Generation

**Script:** `scripts/generate-utilities.cjs`  
**Trigger:** Runs before Vite build via `pnpm build` and `pnpm dev` scripts

```json
{
  "scripts": {
    "build": "pnpm generate:utilities --all && vite build && node scripts/build-bundle.mjs",
    "dev": "pnpm generate:utilities --all && vite build --watch"
  }
}
```

**Purpose:** Generates CSS utility classes for components from configuration files.

**How It Works:**

1. Reads the `*.utilities.config.cjs` files listed in `COMPONENT_CONFIGS`, in the script
2. Generates a `.module.css` file next to each one
3. Writes each value that starts with `--` as `var(--…)`, and the other values as they are

**Example Config:** `src/foundation/Box/box.utilities.config.cjs` (excerpt)

```javascript
module.exports = {
  component: 'Box',
  outputFile: 'Box.module.css',

  utilities: {
    padding: {
      property: 'padding',
      values: {
        none: '0',
        compact: '--lufa-semantic-ui-spacing-compact', // → var(--lufa-semantic-ui-spacing-compact)
        default: '--lufa-semantic-ui-spacing-default',
        comfortable: '--lufa-semantic-ui-spacing-comfortable',
      },
    },
  },
};
```

To generate the CSS of a new component, add its config file to `COMPONENT_CONFIGS`.

#### Package Exports

**Strategy:** Explicit exports, ESM only

```json
{
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/src/index.d.ts",
      "cdn": "./dist/bundle.mjs",
      "import": "./dist/lufa-ui.mjs",
      "default": "./dist/lufa-ui.mjs"
    },
    "./style.css": {
      "types": "./dist/style.css.d.ts",
      "default": "./dist/style.css"
    }
  },
  "main": "./dist/lufa-ui.mjs",
  "module": "./dist/lufa-ui.mjs",
  "types": "./dist/src/index.d.ts"
}
```

After `pnpm build`, `pnpm test:dist` checks the output: the directives, no stale file, no folder of the package manager, the order of the conditions in `exports`, and the names, imports and licences of `bundle.mjs`. `pnpm typecheck:consumer` compiles `consumer-types/consumer.tsx` against the built package, as an app would import it, once for each of `bundler`, `node16` and `nodenext` module resolution. It catches a published type that does not resolve, because the test imports the package by its name and has no `paths` or `types` escape hatch.

**Consumer Usage:**

```javascript
import { Box, Button } from '@grasdouble/lufa_design-system';

import '@grasdouble/lufa_design-system/style.css';
```

---

### Tokens Package

**Location:** `packages/design-system/tokens/`  
**Build Tool:** Style Dictionary 5  
**Config File:** `style-dictionary.config.js`

#### Token Build Pipeline

```
JSON source files (4 levels)
  ↓ validate:tokens        (prebuild)
  ↓ Style Dictionary       CSS files, JSON values, JSON metadata, map
  ↓ merge:tokens           merged source file
  ↓ stats:generate         token counts
  ↓ check:size             size budgets
dist/
```

**Source Files:**

```
src/
├── primitives/**/*.json   (Level 1)
├── core/**/*.json         (Level 2)
├── semantic/**/*.json     (Level 3)
└── component/**/*.json    (Level 4)
```

The number of tokens of each level is in `dist/token-statistics.json`, and in the README of the package.

**Preprocessor:** `add-wcag-metadata` adds contrast data to the solid hex colors (`build/preprocessors/`)

#### Custom Formats

| Format                      | Output                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------- |
| `css/variables-with-modes`  | `tokens.css`: the variables, with the light, dark and high-contrast values             |
| `css/themeable-tokens`      | `themeable-tokens*.css`: templates for theme authors                                   |
| `json/nested-with-metadata` | `tokens-metadata.json`: `value`, `type`, `description` and `extensions` of each token  |
| `json/vscode-map`           | `tokens.map.json`: values by CSS variable and by token path, for the VS Code extension |

**Why `json/nested-with-metadata`?** Style Dictionary's built-in `json/nested` format keeps only the values. The custom format also keeps the descriptions and the extensions.

#### Output Platforms

Both platforms list their `transforms` and use no `transformGroup`, so that the custom `size/rem/fluid` replaces the built-in `size/rem`. The custom transforms are in `build/transforms/`, and the full lists are in the config file.

**1. CSS Platform**

```javascript
css: {
  prefix: 'lufa',           // → --lufa-primitive-color-blue-600
  buildPath: 'dist/',
  transforms: ['attribute/cti', 'name/kebab', …],
  files: [
    {
      destination: 'tokens.css',
      format: 'css/variables-with-modes',
      options: {
        outputReferences: true,  // ✅ Preserves 4-level cascade
        prefix: 'lufa',
      },
    },
    …                       // themeable-tokens.css, and its starter, extended and advanced versions
  ]
}
```

`tokens.css` declares every variable under `[data-theme]`. The variables that change with the mode also have a value under `[data-theme][data-mode='dark']` and `[data-theme][data-mode='high-contrast']`. Without a `data-theme` attribute on the page, no variable applies.

**Reference Preservation Example** (light mode):

```css
/* outputReferences: true preserves cascade */
--lufa-primitive-color-blue-600: #2563eb;
--lufa-core-color-brand-primary-default: var(--lufa-primitive-color-blue-600);
--lufa-semantic-interactive-action-primary-default: var(--lufa-core-color-brand-primary-default);
--lufa-component-button-type-solid-variant-primary-background-default: var(
  --lufa-semantic-interactive-action-primary-default
);
```

**2. JSON Platform**

```javascript
json: {
  buildPath: 'dist/',
  transforms: ['attribute/cti', 'name/kebab', …],
  files: [
    {
      destination: 'tokens-values.json',
      format: 'json/nested',                // Style Dictionary built-in
    },
    {
      destination: 'tokens-metadata.json',
      format: 'json/nested-with-metadata',  // Custom format
    },
    {
      destination: 'tokens.map.json',
      format: 'json/vscode-map',            // Custom format
    },
  ]
}
```

**3. Scripts that run after Style Dictionary**

- `scripts/merge-tokens.mjs` writes `tokens-source-merged.json`: every source file in one, with the references not resolved
- `scripts/generate-token-statistics.mjs` writes `token-statistics.json`. It fails when the counts in the README are out of date: run `pnpm stats:update`
- `scripts/check-package-size.mjs` fails when `dist/` or one of its large files exceeds its budget

#### Package Exports

```json
{
  "type": "module",
  "exports": {
    ".": "./dist/tokens-values.json",
    "./tokens.css": "./dist/tokens.css",
    "./values": "./dist/tokens-values.json",
    "./metadata": "./dist/tokens-metadata.json",
    "./merged": "./dist/tokens-source-merged.json",
    "./map": "./dist/tokens.map.json",
    "./statistics": "./dist/token-statistics.json",
    "./themeable": "./dist/themeable-tokens.css",
    "./themeable-starter": "./dist/themeable-tokens-starter.css",
    "./themeable-extended": "./dist/themeable-tokens-extended.css",
    "./themeable-advanced": "./dist/themeable-tokens-advanced.css",
    "./tokens.map.json": "./dist/tokens.map.json"
  },
  "main": "./dist/tokens-values.json"
}
```

**Consumer Usage:**

```typescript
import tokens from '@grasdouble/lufa_design-system-tokens';

console.log(tokens.primitive.color.blue[600]); // "#2563eb"
```

```css
/* Only without the components: the style.css of the main package already includes tokens.css */
@import '@grasdouble/lufa_design-system-tokens/tokens.css';

.panel {
  padding: var(--lufa-semantic-ui-spacing-default);
}
```

The scripts are in [Build Scripts Reference](#build-scripts-reference).

---

### Themes Package

**Location:** `packages/design-system/themes/`  
**Build Script:** `scripts/copy-themes.ts`

`pnpm build` empties `dist/`, then copies the CSS files of `src/` that the script lists. Each theme has its own entry in `exports`, such as `@grasdouble/lufa_design-system-themes/ocean.css`. To publish a new theme, add it to the list of the script and to `exports`.

`pnpm validate:theme:all` checks the themes with the CLI, which must be built first. `pnpm test` compares them with the built tokens.

---

### Storybook Package

**Location:** `packages/design-system/storybook/`  
**Build Tool:** Storybook 10 with React-Vite builder  
**Config Files:** `.storybook/main.ts`, `.storybook/preview.tsx`, `.storybook/manager.ts`

#### Storybook Configuration

**Framework:** `@storybook/react-vite` (uses Vite internally)

```typescript
// .storybook/main.ts
{
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  features: {
    backgrounds: false,
  },
  addons: [
    '@storybook/addon-a11y',    // Accessibility checks
    '@storybook/addon-docs',    // Documentation pages
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  typescript: {
    reactDocgen: 'react-docgen-typescript',  // Extract prop types from TS
  },
}
```

`@storybook/addon-themes` is installed but disabled: `preview.tsx` handles the theme and the mode.

#### Preview Configuration

**Styles:** `preview.tsx` imports `src/style.css`, which imports the `style.css` of the main package and the CSS file of each theme

**Theme and Mode Decorator** (`preview.tsx`)

```typescript
const withThemeAndMode: Decorator = (Story, context) => {
  const theme: string = context.globals.theme ?? 'default';
  const mode: string = context.globals.mode ?? 'light';

  return (
    <ThemeAndModeWrapper theme={theme} mode={mode}>
      <Story />
    </ThemeAndModeWrapper>
  );
};
```

`ThemeAndModeWrapper` sets `data-theme` and `data-mode` on `<html>` and on the element around the story. The default theme is an empty `data-theme`.

**Global Toolbar Controls:**

- **Theme Selector:** the default theme and each theme of the themes package. The list is in `globalTypes.theme`
- **Mode Selector:** Light, Dark and High Contrast

**Story Sorting:** `storySort` sorts by title in numeric order (`2. Guides` before `10. Overlay`), then puts the `Playground` story of a component first, then sorts by story id

**Accessibility:** `addon-a11y` runs the `wcag2a` and `wcag2aa` rules

**Layout:** `centered` (default for all stories)

**Viewport Configuration:** Custom breakpoints imported from `./breakpoints.ts`

#### Build Output

**Development:**

```bash
pnpm dev  # → http://localhost:6006
```

**Production:**

```bash
pnpm build  # → storybook-static/ (static HTML site)
```

**Output Directory:** `storybook-static/` (deployable to any static host)

#### Dependencies

**Runtime:**

- `@grasdouble/lufa_design-system` - Components shown in the stories
- `@grasdouble/lufa_design-system-themes` - Theme CSS files
- `@grasdouble/lufa_design-system-tokens` - Token JSON (for stories)
- `react` + `react-dom` - React 19

**Dev Only:**

- `@storybook/*` - Storybook core and addons
- `@vitejs/plugin-react` - Vite React plugin
- `eslint-plugin-storybook` - Storybook-specific linting

---

### Docusaurus Package

**Location:** `packages/design-system/docusaurus/`  
**Build Tool:** Docusaurus 3, with Rspack as the bundler (`future.faster` in the config file)  
**Config File:** `docusaurus.config.ts`

- `pnpm dev` clears the cache, then starts the development server
- `pnpm build` clears the cache, then writes the static site to `build/`. A broken link fails the build (`onBrokenLinks: 'throw'`)

---

### CLI Package

**Location:** `packages/design-system/cli/`  
**Build Tool:** TypeScript, with `tsconfig.build.json`

`pnpm build` empties `dist/`, then compiles `src/`. The package provides the `lufa-ds-cli` command, which runs `dist/cli.js`.

---

### Playwright Package

**Location:** `packages/design-system/playwright/`  
**Build Tool:** Playwright Component Testing  
**Config File:** `playwright-ct.config.ts`

#### Component Testing Configuration

**Mode:** Component Testing (NOT End-to-End)

```typescript
// playwright-ct.config.ts
{
  testDir: './',
  snapshotDir: './__snapshots__',
  timeout: 10 * 1000,              // 10s per test, 30s in Firefox and WebKit
  fullyParallel: true,             // Parallel execution
  forbidOnly: !!process.env.CI,   // Fail CI if test.only found
  retries: process.env.CI ? 2 : 0, // Retry flaky tests on CI
  workers: process.env.CI ? 4 : undefined, // One per CPU of the CI runner
  reporter: [['line'], ['html', { … }]],   // On CI, also json and junit
  use: {
    trace: 'on-first-retry',       // Collect trace on retry
    ctPort: 3100,                  // Component test server port
    ctViteConfig: { … }            // Development build of React, Docusaurus alias
  }
}
```

**Test Discovery:** Every `*.spec.ts` and `*.spec.tsx` file of the package, all in `src/`

#### Browser Projects

| Project          | Tests                                                                     |
| ---------------- | ------------------------------------------------------------------------- |
| `chromium-light` | Every test                                                                |
| `chromium-dark`  | The `Visual Regression` tests, in dark mode                               |
| `firefox`        | The specs of `CROSS_BROWSER_SPECS`, without the `Visual Regression` tests |
| `webkit`         | The same as `firefox`                                                     |

`firefox` runs on CI. Locally, it needs `PLAYWRIGHT_FIREFOX=1`, because this version of Firefox does not start on macOS 27. The two mobile projects are commented out.

#### Test Server

**Behind the Scenes:** Playwright CT builds the components with Vite, then serves them on port 3100 to render them in isolation.

**Process:**

1. Test file imports component: `import { Button } from '@grasdouble/lufa_design-system'`
2. Playwright CT builds the harnesses and components with Vite, and starts the Vite preview server
3. Component rendered in headless browser. `playwright/index.tsx` makes `mount` wait for this render and its effects
4. Test assertions run against real DOM
5. Visual snapshots captured if specified

#### Snapshot Management

**Storage:** `__snapshots__/` directory, which mirrors the paths of the test files

**Scripts:**

```json
{
  "scripts": {
    "test-ct": "playwright test -c playwright-ct.config.ts",
    "test-ct:ui": "playwright test -c playwright-ct.config.ts --ui",
    "test-ct:update-snapshots": "playwright test -c playwright-ct.config.ts --update-snapshots=all && pnpm run compress-snapshots",
    "compress-snapshots": "bash scripts/compress-snapshots-manual.sh",
    "docker:update-snapshots-linux": "bash scripts/docker-update-snapshots-linux.sh"
  }
}
```

**Snapshot Compression:** Custom scripts compress PNG snapshots to reduce repo size (via `lint-staged` hook on commit)

**Linux Snapshots:** Generated on CI by the `snapshot-update` label, or locally with Docker. macOS and Linux have separate files, because they draw text differently

#### Dependencies

**Test Runtime:**

- `@playwright/experimental-ct-react` - Component testing framework
- `@axe-core/playwright` - Accessibility checks
- `@grasdouble/lufa_design-system` - Components under test
- `react` + `react-dom` - React 19

**Dev Only:**

- `@types/node`, `@types/react`, `@types/react-dom` - TypeScript types

---

## Build Pipeline

### Full Build Sequence

**From Clean State:**

```bash
# 1. Install dependencies (all packages)
pnpm install

# 2. Build tokens (FIRST - the other packages use them)
cd packages/design-system/tokens
pnpm build
# → validate:tokens  (prebuild)
# → dist/tokens.css and dist/themeable-tokens*.css
# → dist/tokens-values.json, dist/tokens-metadata.json, dist/tokens.map.json
# → dist/tokens-source-merged.json
# → dist/token-statistics.json

# 3. Build themes
cd ../themes
pnpm build
# → dist/<theme>.css

# 4. Build main components (imports tokens.css)
cd ../main
pnpm build
# → pnpm generate:utilities --all  (pre-build)
# → vite build
# → dist/lufa-ui.mjs (entry) and one .mjs per module
# → dist/bundle.mjs (the same in one file, for a CDN)
# → dist/style.css
# → dist/src/index.d.ts
# → dist/THIRD-PARTY-LICENSES.md (licences of the bundled packages)

# 5. Build Storybook (imports main, themes and tokens)
cd ../storybook
pnpm build
# → storybook-static/

# 6. Build Docusaurus (imports main, themes and tokens)
cd ../docusaurus
pnpm build
# → build/

# 7. Run tests (they need steps 2 and 4)
cd ../playwright
pnpm exec playwright install  # Browsers, for the first run and after an update of Playwright
pnpm test-ct
```

**Root-Level Convenience Scripts:**

```bash
pnpm ds:tokens:build       # Step 2
pnpm ds:themes:build       # Step 3
pnpm ds:main:build         # Step 4
pnpm ds:storybook:build    # Step 5
pnpm ds:docusaurus:build   # Step 6
pnpm ds:playwright:ci      # Step 7, without the installation of the browsers
pnpm ds:all:build          # Steps 2-6 (sequential)
pnpm ds:cli:build          # CLI, which ds:all:build leaves out
```

### Watch Mode (Development)

**Main, Storybook and Docusaurus together, from the root:**

```bash
pnpm ds:all:dev
```

Build the tokens and the themes first. These two packages have no watch mode: after a change, run `pnpm ds:tokens:build` then `pnpm ds:main:build`, or `pnpm ds:themes:build`.

**Main (Auto-rebuild on change):**

```bash
cd packages/design-system/main
pnpm dev  # vite build --watch
```

`pnpm dev` does not build `dist/bundle.mjs`, and removes the one of an earlier build. Run `pnpm build` before `pnpm test:dist`.

**Storybook (Hot Module Replacement):**

```bash
cd packages/design-system/storybook
pnpm dev  # storybook dev -p 6006 --no-open
```

Storybook reads `main/dist/`. To see the changes of a component, also run `pnpm dev` in `main`.

**Playwright (Interactive UI):**

```bash
cd packages/design-system/playwright
pnpm test-ct:ui  # Interactive test runner
```

---

## Output Formats

### Summary Table

| Package        | Output Files                        | Format                | Purpose                      |
| -------------- | ----------------------------------- | --------------------- | ---------------------------- |
| **tokens**     | `dist/tokens.css`                   | CSS custom properties | CSS variable definitions     |
|                | `dist/themeable-tokens*.css`        | CSS templates         | Starting point for a theme   |
|                | `dist/tokens-values.json`           | JSON (nested)         | JavaScript/TypeScript import |
|                | `dist/tokens-metadata.json`         | JSON (with metadata)  | Documentation, CLI           |
|                | `dist/tokens-source-merged.json`    | JSON (DTCG source)    | Source tokens in one file    |
|                | `dist/tokens.map.json`              | JSON                  | VS Code extension            |
|                | `dist/token-statistics.json`        | JSON                  | Token counts                 |
| **themes**     | `dist/<theme>.css`                  | CSS                   | Theme variants               |
| **main**       | `dist/lufa-ui.mjs`, `dist/**/*.mjs` | ES modules            | Component library            |
|                | `dist/bundle.mjs`                   | ES module, one file   | Use from a CDN               |
|                | `dist/style.css`                    | CSS                   | Tokens and component styles  |
|                | `dist/**/*.d.ts`                    | TypeScript types      | Type definitions             |
| **storybook**  | `storybook-static/**`               | Static HTML/JS/CSS    | Component stories            |
| **docusaurus** | `build/**`                          | Static HTML/JS/CSS    | Documentation site           |
| **cli**        | `dist/**/*.js`                      | ES modules            | `lufa-ds-cli` command        |
| **playwright** | `__snapshots__/**/*.png`            | PNG images            | Visual regression baselines  |

Two checks limit the sizes: `tokens/scripts/check-package-size.mjs` for the tokens, at each build, and `.github/actions/design-system-performance-budgets/budgets.json` for the main package, on CI.

### Package Distribution

**Published to GitHub Package Registry:**

```
@grasdouble/lufa_design-system
├── dist/lufa-ui.mjs       (main entry)
├── dist/**/*.mjs          (one file per module)
├── dist/bundle.mjs        (the same in one file, for a CDN)
├── dist/vendor/           (bundled packages)
├── dist/style.css         (tokens and styles)
├── dist/src/index.d.ts    (types)
└── dist/THIRD-PARTY-LICENSES.md  (licences of the bundled packages)

@grasdouble/lufa_design-system-tokens
└── dist/                  (every file of the table above)

@grasdouble/lufa_design-system-themes
└── dist/<theme>.css       (one file per theme)

@grasdouble/lufa_design-system-cli
├── bin/lufa-ds-cli        (command)
└── dist/                  (compiled code)
```

**Storybook and Docusaurus (Private):** Not published; deployed as static sites

**Playwright (Private):** Not published; internal testing only

---

## Optimization Strategies

### 1. Tokens Package

**Optimizations:**

- ✅ **CSS cascade preserved** (`outputReferences: true`) - A theme overrides one variable, and the variables that refer to it follow
- ✅ **Metadata separate** - The default entry (`tokens-values.json`) contains only the values
- ✅ **Size budgets** - `pnpm check:size` fails the build when an output is too large

### 2. Main Package

**Optimizations:**

- ✅ **No JavaScript minification, except `bundle.mjs`** - Consumers optimize with their own tools (Webpack, Vite, etc.)
- ✅ **ES modules, one file per module** - An app that imports only `Button` downloads about 5 KB (gzipped) instead of 21 KB
- ✅ **lucide-react bundled** - Consumers do not install it
- ✅ **External React** - Prevents duplicate React in consumer bundles
- ✅ **CSS Modules** - Scoped styles, no naming conflicts
- ✅ **Utility generation** - Pre-build step (no runtime cost)

**Size and Build Time:**

The `performance-budgets` job of `ds-tools-packages-ci.yml` measures them on CI, and fails when one exceeds its budget. The budgets are in `.github/actions/design-system-performance-budgets/budgets.json`. To measure the sizes locally, from the root:

```bash
pnpm ds:main:build
node .github/actions/design-system-performance-budgets/measure-bundle-size.mjs
```

### 3. Storybook Package

**Optimizations:**

- ✅ **Selective addons** - Only 2 addons (a11y, docs)
- ✅ **Static build** - No server required for deployment

### 4. Playwright Package

**Optimizations:**

- ✅ **Few specs in Firefox and WebKit** - They run only `CROSS_BROWSER_SPECS`, the components whose behaviour depends on the browser
- ✅ **Dark mode for screenshots only** - `chromium-dark` runs only the `Visual Regression` tests
- ✅ **Parallel execution** - `fullyParallel: true`, with four workers on CI
- ✅ **Snapshot compression** - PNG optimization via scripts
- ✅ **CI retries** - Up to two for each failed test

**Time budget:** `.github/config/playwright-budgets.json`. The workflow reports a longer run in its comment on the pull request, but does not fail.

---

## Development vs Production

### Development Mode

**Goal:** Fast feedback loops, debugging-friendly

| Package        | Dev Command       | Features                                   |
| -------------- | ----------------- | ------------------------------------------ |
| **tokens**     | `pnpm build`      | No watch mode                              |
| **themes**     | `pnpm build`      | No watch mode                              |
| **main**       | `pnpm dev`        | Vite watch mode, sourcemaps                |
| **storybook**  | `pnpm dev`        | HMR, React Fast Refresh                    |
| **docusaurus** | `pnpm dev`        | Development server                         |
| **cli**        | `pnpm dev`        | Runs the sources with `tsx`                |
| **playwright** | `pnpm test-ct:ui` | Interactive test UI, time-travel debugging |

### Production Mode

**Goal:** Artifacts for distribution

| Package        | Build Command  | Features                                                               |
| -------------- | -------------- | ---------------------------------------------------------------------- |
| **tokens**     | `pnpm build`   | Validation, clean `dist/`, size check                                  |
| **themes**     | `pnpm build`   | Clean `dist/`, copy of the themes                                      |
| **main**       | `pnpm build`   | Generate utilities, Vite build, types, `bundle.mjs`                    |
| **storybook**  | `pnpm build`   | Static site generation                                                 |
| **docusaurus** | `pnpm build`   | Static site generation                                                 |
| **cli**        | `pnpm build`   | Clean `dist/`, TypeScript compilation                                  |
| **playwright** | `pnpm test-ct` | Every [browser project](#browser-projects), Firefox only when it is on |

**For the main package:**

- `pnpm dev` and `pnpm build` use the same Vite configuration: sourcemaps, minified CSS, JavaScript not minified
- Only `pnpm build` creates `bundle.mjs`, which is minified
- Both remove the files of an earlier build from `dist/`

### CI/CD Considerations

**Workflows (GitHub Actions), in `.github/workflows/`:**

| Workflow                           | Role                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `ds-tools-packages-ci.yml`         | Token and theme tests, checks of the published package, lint, typecheck, validation and format of each package, then size and time budgets |
| `ds-tools-playwright-ct.yml`       | Component tests, with visual regression. The `snapshot-update` label updates the Linux snapshots                                           |
| `ds-tools-storybook-on-pr.yml`     | Publishes the Storybook of a pull request to GitHub Pages, with the `publish-storybook` label                                              |
| `global-tools-lint.yml`            | `pnpm all:build`, then lint, typecheck and format of the repository, and the CLI tests                                                     |
| `global-release-changeset.yml`     | `pnpm all:build`, then versions or publishes the packages                                                                                  |
| `ds-release-lufa-prod-publish.yml` | Deploys Storybook or Docusaurus to production, started by hand                                                                             |

**Build steps**, the same in each `ds-*` workflow that builds:

```yaml
- name: 📦 Install dependencies
  run: pnpm install --frozen-lockfile

- name: 🏗️ Build design system
  uses: ./.github/actions/design-system-build
  with:
    build-storybook: 'false' # 'true' to deploy Storybook
    build-docusaurus: 'false' # 'true' to deploy Docusaurus
```

The action builds tokens, cli, themes and main, in this order, then Storybook and Docusaurus if asked.

**Caching:**

- `design-system-build` caches the `dist/` folders of tokens, cli, themes and main, and skips their build when the sources are unchanged. Storybook and Docusaurus have their own caches
- `install-playwright` caches the Playwright browsers

**Artifacts** of `ds-tools-playwright-ct.yml`:

- `playwright-test-results` and `playwright-html-report`, for each run
- `visual-diffs` and `baseline-snapshots`, when a screenshot differs

---

## Build Scripts Reference

### Tokens Package

```json
{
  "prebuild": "pnpm validate:tokens",
  "build": "pnpm clean && style-dictionary build --config ./style-dictionary.config.js && pnpm merge:tokens && pnpm stats:generate && pnpm check:size",
  "check:size": "node scripts/check-package-size.mjs",
  "clean": "rm -rf dist",
  "merge:tokens": "node scripts/merge-tokens.mjs",
  "stats:generate": "node scripts/generate-token-statistics.mjs",
  "stats:update": "node scripts/generate-token-statistics.mjs --write-readme",
  "validate:tokens": "node build/validators/token-consistency.js"
}
```

**Notes:**

- pnpm runs `prebuild` before `build`: an invalid token stops the build
- `clean` ensures no stale files
- `validate:tokens` checks the rules of the token architecture, such as the modes, the hierarchy of the references and the theme levels. The list is at the top of the validator
- `stats:update` also updates the counts in the README

### Themes Package

```json
{
  "build": "pnpm clean && tsx scripts/copy-themes.ts",
  "clean": "rm -rf dist",
  "validate:theme:all": "lufa-ds-cli theme-validate --dir src"
}
```

### Main Package

```json
{
  "build": "pnpm generate:utilities --all && vite build && node scripts/build-bundle.mjs",
  "dev": "pnpm generate:utilities --all && vite build --watch",
  "generate:utilities": "node scripts/generate-utilities.cjs"
}
```

**Notes:**

- `generate:utilities` runs BEFORE Vite build (order critical)
- `build-bundle.mjs` runs AFTER it: it reads `dist/lufa-ui.mjs`, and `vite build` removes the files it did not write
- To watch, use `pnpm dev`. Arguments added to `pnpm build`, such as `-w`, go to `build-bundle.mjs`, not to Vite

### Storybook Package

```json
{
  "build": "storybook build",
  "dev": "storybook dev -p 6006 --no-open"
}
```

**Notes:**

- `--no-open` prevents auto-opening browser
- Default output: `storybook-static/`

### Docusaurus Package

```json
{
  "build": "pnpm clear && docusaurus build",
  "clear": "docusaurus clear",
  "dev": "pnpm clear && docusaurus start"
}
```

### CLI Package

```json
{
  "build": "pnpm clean && tsc -p tsconfig.build.json",
  "clean": "rm -rf dist",
  "dev": "tsx src/cli.ts"
}
```

### Playwright Package

```json
{
  "test": "playwright test -c playwright-ct.config.ts",
  "test-ct": "playwright test -c playwright-ct.config.ts",
  "test-ct:ui": "playwright test -c playwright-ct.config.ts --ui",
  "test-ct:update-snapshots": "playwright test -c playwright-ct.config.ts --update-snapshots=all && pnpm run compress-snapshots",
  "compress-snapshots": "bash scripts/compress-snapshots-manual.sh",
  "docker:update-snapshots-linux": "bash scripts/docker-update-snapshots-linux.sh"
}
```

**Notes:**

- `test` and `test-ct` run the same command
- `test-ct:update-snapshots`, `compress-snapshots` and `docker:update-snapshots-linux` need `oxipng`
- The Docker script creates the Linux snapshots in the official Playwright image

### Root-Level Orchestration

```json
{
  "ds:all:build": "pnpm ds:tokens:build && pnpm ds:themes:build && pnpm ds:main:build && pnpm ds:storybook:build && pnpm ds:docusaurus:build",
  "ds:all:dev": "concurrently \"pnpm ds:main:dev\" \"pnpm ds:storybook:dev\" \"pnpm ds:docusaurus:dev\"",
  "ds:cli:build": "pnpm --filter @grasdouble/lufa_design-system-cli run build",
  "ds:docusaurus:build": "pnpm --filter @grasdouble/lufa_design-system-docusaurus run build",
  "ds:main:build": "pnpm --filter @grasdouble/lufa_design-system run build",
  "ds:playwright:ci": "pnpm --filter @grasdouble/lufa_design-system-playwright test-ct",
  "ds:storybook:build": "pnpm --filter @grasdouble/lufa_design-system-storybook run build",
  "ds:themes:build": "pnpm --filter @grasdouble/lufa_design-system-themes run build",
  "ds:tokens:build": "pnpm --filter @grasdouble/lufa_design-system-tokens run build"
}
```

**Notes:**

- `ds:all:build` respects build order (sequential with `&&`)
- Use `--filter` for workspace package selection

---

## Troubleshooting

### Common Build Issues

#### 1. A package cannot resolve `@grasdouble/lufa_design-system*`

**Cause:** The `exports` of the packages point to `dist/`, and the package it imports is not built

**Solution:** From the root, build the packages in order:

```bash
pnpm ds:tokens:build
pnpm ds:themes:build
pnpm ds:main:build
```

#### 2. The `--lufa-*` variables have no value

**Cause:** The page has no `data-theme` attribute, or does not import the CSS. The variables are declared under `[data-theme]`

**Solution:** Set the attribute, which is empty for the default theme, and import `style.css`. It already contains `tokens.css`:

```html
<html lang="en" data-theme=""></html>
```

```typescript
import '@grasdouble/lufa_design-system/style.css';
```

#### 3. The build of main fails with "is not a dependency or a peer dependency"

**Cause:** A published type imports a package that consumers do not install, such as a `devDependency`

**Solution:** Remove the package from the exported types, or move it to `dependencies` or `peerDependencies`

#### 4. The build of tokens fails with "README token statistics are stale"

**Cause:** The number of tokens changed, and the README has the old counts

**Solution:** Style Dictionary has already written its files at this step. Update the README, then build again:

```bash
cd packages/design-system/tokens
pnpm stats:update
pnpm build
```

#### 5. Storybook or the Playwright tests do not see a component or a change

**Cause:** They read `main/dist/`. The component is not exported, or main was not built after the change

**Solution:** Export the component from the index of its category, which `src/index.ts` exports:

```typescript
// src/interaction/index.ts
export { Button } from './Button';
```

Then run `pnpm ds:main:build` from the root.

---

## Future Optimization Opportunities

### Short-Term

1. **Test mobile viewports in Playwright** - The two mobile projects are commented out in `playwright-ct.config.ts`
2. **Implement CSS code splitting** - Separate component CSS files (optional import)
3. **Add Storybook composition** - Split the stories into several Storybooks

### Long-Term

1. **Multi-format builds** - Add UMD/CJS for legacy environments (if needed)
2. **CSS-in-JS option** - Provide styled-components/emotion version (parallel to CSS Modules)
3. **Web Components output** - Build custom elements version for framework-agnostic usage

---

## Summary

- **Build order:** tokens → themes → main → storybook → docusaurus, with `pnpm ds:all:build`
- **Output of main:** ES modules with types and sourcemaps, one CSS file, and `bundle.mjs` for a CDN
- **Development:** `pnpm ds:all:dev` watches main, Storybook and Docusaurus. Tokens and themes have no watch mode
- **Tests:** Playwright CT for behavior, accessibility and visual regression, with `pnpm ds:playwright:ci`
- **Budgets:** on CI for the size and the build time of main, at each build for the size of the tokens
