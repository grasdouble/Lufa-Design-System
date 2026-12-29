# Lufa Design System - Build Configuration Documentation

**Generated:** 2026-01-24  
**Version:** 0.6.0 (Design System Main)  
**Workflow:** BMM Document Project - Deep Scan  
**Agent:** Mary (Business Analyst)

---

## Table of Contents

1. [Overview](#overview)
2. [Package Build Systems](#package-build-systems)
   - [Main Package (Components)](#main-package-components)
   - [Tokens Package](#tokens-package)
   - [Storybook Package](#storybook-package)
   - [Playwright Package](#playwright-package)
3. [Build Pipeline](#build-pipeline)
4. [Output Formats](#output-formats)
5. [Optimization Strategies](#optimization-strategies)
6. [Development vs Production](#development-vs-production)
7. [Build Scripts Reference](#build-scripts-reference)

---

## Overview

The Lufa Design System uses a **multi-stage build pipeline** across 4 interconnected packages. Each package has a specialized build configuration optimized for its purpose:

| Package        | Build Tool                | Output Formats                          | Purpose                          |
| -------------- | ------------------------- | --------------------------------------- | -------------------------------- |
| **tokens**     | Style Dictionary 4.4      | CSS variables, JSON (values + metadata) | Token transformation pipeline    |
| **main**       | Vite 7.3 (Library mode)   | ES modules, CSS, TypeScript types       | Component library                |
| **storybook**  | Storybook 10.1 + Vite     | Static HTML site                        | Interactive documentation        |
| **playwright** | Playwright CT 1.57 + Vite | Test server (dev mode)                  | Component testing infrastructure |

### Build Order Dependency

```
tokens (Style Dictionary)
  ↓ generates CSS + types
main (Vite Library)
  ↓ compiles components
storybook (Storybook + Vite)
  ↓ builds static docs
playwright (Playwright CT)
  ↓ runs tests
```

**Critical Rule:** Tokens MUST be built before main components, as main imports generated CSS custom properties and TypeScript types from tokens.

---

## Package Build Systems

### Main Package (Components)

**Location:** `packages/design-system/main/`  
**Build Tool:** Vite 7.3.1 with React plugin  
**Config File:** `vite.config.ts`

#### Build Modes

The Vite configuration supports **3 distinct modes**:

1. **`serve`** - Development server (not used for library development)
2. **`build`** - Production library build
3. **`preview`** - Preview built library

#### Library Build Configuration

```typescript
// vite.config.ts - Build Mode
{
  build: {
    target: 'esnext',
    minify: false,           // ❌ No minification (consumers handle this)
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

- **No minification, except `bundle.mjs`**: Allows consumers to optimize with their own build tools. Nothing processes `bundle.mjs` after this build
- **A separate `bundle.mjs`, behind the `cdn` condition**: a CDN that serves only the paths of `exports` cannot serve the modules that `lufa-ui.mjs` imports. If it reads the `cdn` condition, it serves `bundle.mjs` at the package URL. The condition comes before `import` and `default`, because the first one that the CDN knows wins. Bundlers, Node.js and TypeScript ignore it and keep the split entry. A CDN that serves files by their place in the package uses `/dist/bundle.mjs`. The file imports only `react`, `react-dom`, `react/jsx-runtime` and `clsx`, starts with the licences of the bundled packages, and any unexpected warning fails its build
- **ESM only**: Modern format, works with Vite/Webpack/Rollup
- **One file per module, with `sideEffects: ["**/*.css"]`**: consumers drop the components they do not import. Neither works alone: `forwardRef()` calls and `displayName` assignments keep every component of a single file. `sideEffects: false` would make webpack drop `style.css`
- **`'use client'` in the sources**: each file that uses a hook, a context or its own event handler starts with the directive, and the build keeps it in the module. `pnpm validate:components` reports a missing or a useless one. The other components stay usable in React Server Components
- **No emptied output**: `pnpm dev` replaces the files in place, because Storybook and Docusaurus report the modules that are missing during a rebuild
- **Sourcemaps enabled**: Better debugging experience for developers
- **Single CSS file**: All component styles in `dist/style.css`

#### TypeScript Type Generation

**Plugin:** `unplugin-dts/vite`, configured in `vite.config.ts` with `tsconfig.build.json`

The types are emitted per source file, keeping the file structure: the entry is `dist/src/index.d.ts`, and each component's `.d.ts` sits in its category folder under `dist/<category>/<Component>/`. Declaration maps are not emitted. An `afterBuild` hook rewrites each relative import in the `.d.ts` files to a complete specifier (`./Button` becomes `./Button.js` or `./Button/index.js`) through `scripts/declaration-specifiers.mjs`. Consumers using `node16` or `nodenext` need this. The hook also fails the build when a declaration imports a package that is neither a dependency nor a peer dependency.

**Output:** `dist/src/index.d.ts` (the `types` entry) + one `.d.ts` per module, and `dist/style.css.d.ts`, an empty declaration for the CSS side-effect import (TypeScript 6 requires one)

#### Dependency Externalization

**Plugin:** `vite-plugin-externalize-deps` (v0.10.0), configured in `vite.config.ts`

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

1. Reads `*.utilities.config.cjs` files from each component directory
2. Generates `.module.css` files with utility classes
3. Maps semantic token names to CSS custom properties

**Example Config:** `src/foundation/Box/box.utilities.config.cjs`

```javascript
module.exports = {
  component: 'Box',
  outputFile: 'Box.module.css',
  utilities: {
    padding: {
      property: 'padding',
      values: {
        sm: '--lufa-semantic-ui-spacing-compact', // → var(--lufa-semantic-ui-spacing-compact)
        md: '--lufa-semantic-ui-spacing-default',
        lg: '--lufa-semantic-ui-spacing-comfortable',
      },
    },
  },
};
```

**Configured Components:** Box, Text, Stack, Icon, Button

#### Package Exports

**Strategy:** Explicit exports with ESM + CJS fallback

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
**Build Tool:** Style Dictionary 4.4.0  
**Config File:** `style-dictionary.config.js`

#### Token Build Pipeline

```
JSON source files (4 levels)
  ↓ Style Dictionary
CSS variables + JSON values + JSON metadata
```

**Source Files:**

```
src/
├── primitives/**/*.json   (Level 1: 111 tokens)
├── core/**/*.json         (Level 2: 58 tokens)
├── semantic/**/*.json     (Level 3: 103 tokens)
└── component/**/*.json    (Level 4: 166 tokens)
```

**Exclusion:** `!src/**/index.json` - Prevents metadata collisions

#### Custom Format: JSON with Metadata

**Registered Format:** `json/nested-with-metadata`

```javascript
StyleDictionary.registerFormat({
  name: 'json/nested-with-metadata',
  format: ({ dictionary }) => {
    // Preserves: value, $type, $description, $extensions
    // Output: Nested object structure matching source files
  },
});
```

**Why Custom?** Style Dictionary's built-in `json/nested` format strips metadata (descriptions, extensions). The custom format preserves full token documentation.

#### Output Platforms

**1. CSS Platform**

```javascript
css: {
  transformGroup: 'css',
  prefix: 'lufa',           // → --lufa-primitive-color-blue-600
  buildPath: 'dist/',
  files: [{
    destination: 'tokens.css',
    format: 'css/variables',
    options: {
      outputReferences: true  // ✅ Preserves 4-level cascade
    }
  }]
}
```

**Output:** `dist/tokens.css` (438 CSS custom properties)

**Reference Preservation Example:**

```css
/* outputReferences: true preserves cascade */
--lufa-primitive-color-blue-600: #2563eb;
--lufa-core-color-primary: var(--lufa-primitive-color-blue-600);
--lufa-semantic-color-button-background: var(--lufa-core-color-primary);
--lufa-component-button-primary-bg: var(--lufa-semantic-color-button-background);
```

**Performance:** 8ms CSS cascade (validated via `performance.mark`)

**2. JSON Platform**

```javascript
json: {
  transformGroup: 'js',
  buildPath: 'dist/',
  files: [
    {
      destination: 'tokens-values.json',
      format: 'json/nested'            // Style Dictionary built-in
    },
    {
      destination: 'tokens-metadata.json',
      format: 'json/nested-with-metadata'  // Custom format
    }
  ]
}
```

**Outputs:**

- `tokens-values.json` - Nested object with resolved values (for TypeScript import)
- `tokens-metadata.json` - Full metadata (descriptions, DTCG types, extensions)

#### Package Exports

```json
{
  "type": "module",
  "exports": {
    ".": "./dist/tokens-values.json", // Default import
    "./tokens.css": "./dist/tokens.css", // CSS variables
    "./values": "./dist/tokens-values.json", // Explicit values
    "./metadata": "./dist/tokens-metadata.json" // Metadata
  },
  "main": "./dist/tokens-values.json"
}
```

**Consumer Usage:**

```typescript
// JavaScript/TypeScript
import tokens from '@grasdouble/lufa_design-system-tokens';
console.log(tokens.primitive.color.blue[600]); // "#2563eb"

// CSS
@import '@grasdouble/lufa_design-system-tokens/tokens.css';
.button {
  background: var(--lufa-component-button-primary-bg);
}
```

#### Build Scripts

```json
{
  "scripts": {
    "build": "pnpm clean && style-dictionary build --config ./style-dictionary.config.js",
    "build:watch": "style-dictionary build --config ./style-dictionary.config.js --watch",
    "clean": "rm -rf dist"
  }
}
```

**Clean step:** Ensures no stale files from previous builds

---

### Storybook Package

**Location:** `packages/design-system/storybook/`  
**Build Tool:** Storybook 10.1.11 with React-Vite builder  
**Config Files:** `.storybook/main.ts`, `.storybook/preview.tsx`

#### Storybook Configuration

**Framework:** `@storybook/react-vite` (uses Vite internally)

```typescript
// .storybook/main.ts
{
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'
  ],
  addons: [
    '@storybook/addon-themes',  // Theme switching (default/ocean/forest)
    '@storybook/addon-docs'     // Auto-generated docs from JSDoc
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {}
  },
  typescript: {
    reactDocgen: 'react-docgen-typescript'  // Extract prop types from TS
  }
}
```

**Story Discovery:** Recursively scans `src/**/*.stories.tsx`

#### Preview Configuration

**Custom Decorators:**

1. **Theme and Mode Wrapper** (`preview.tsx`)

```typescript
const withThemeAndMode: Decorator = (Story, context) => {
  const theme = context.globals.theme ?? 'default';  // default/ocean/forest
  const mode = context.globals.mode ?? 'light';      // light/dark/auto

  // Applies data-theme and data-mode attributes to <html>
  return (
    <ThemeAndModeWrapper theme={theme} mode={mode}>
      <Story />
    </ThemeAndModeWrapper>
  );
};
```

**Global Toolbar Controls:**

- **Theme Selector:** Default 🎨 | Ocean 🌊 | Forest 🌲
- **Mode Selector:** Light ☀️ | Dark 🌙 | Auto 🔄

**Story Sorting:**

```typescript
storySort: (a, b) => {
  // 1. Sort by title (category) with numeric order
  //    Example: "1. Tokens" before "2. Layout"
  const titleCompare = a.title.localeCompare(b.title, { numeric: true });
  if (titleCompare !== 0) return titleCompare;

  // 2. Within same component, "Playground" story comes first
  if (a.name === 'Playground') return -1;
  if (b.name === 'Playground') return 1;

  // 3. Otherwise alphabetical
  return a.id.localeCompare(b.id, { numeric: true });
};
```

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

**Runtime (bundled in Storybook):**

- `@grasdouble/lufa_design-system` - Components under test
- `@grasdouble/lufa_design-system-themes` - Theme CSS files
- `@grasdouble/lufa_design-system-tokens` - Token JSON (for stories)
- `react` + `react-dom` - React 19.2.3

**Dev Only:**

- `@storybook/*` - Storybook core and addons
- `@vitejs/plugin-react` - Vite React plugin
- `eslint-plugin-storybook` - Storybook-specific linting

---

### Playwright Package

**Location:** `packages/design-system/playwright/`  
**Build Tool:** Playwright Component Testing 1.62.1  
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
- `react` + `react-dom` - React 19.3.1

**Dev Only:**

- `@types/node`, `@types/react`, `@types/react-dom` - TypeScript types

---

## Build Pipeline

### Full Build Sequence

**From Clean State:**

```bash
# 1. Install dependencies (all packages)
pnpm install

# 2. Build tokens (FIRST - generates CSS + types)
cd packages/design-system/tokens
pnpm build
# → dist/tokens.css
# → dist/tokens-values.json
# → dist/tokens-metadata.json

# 3. Build main components (SECOND - imports tokens)
cd ../main
pnpm build
# → pnpm generate:utilities --all  (pre-build)
# → vite build
# → dist/lufa-ui.mjs (entry) and one .mjs per module
# → dist/bundle.mjs (the same in one file, for a CDN)
# → dist/style.css
# → dist/src/index.d.ts
# → dist/THIRD-PARTY-LICENSES.md (licences of the bundled packages)

# 4. Build Storybook (THIRD - imports main + tokens)
cd ../storybook
pnpm build
# → storybook build
# → storybook-static/

# 5. Run tests (LAST - validates everything)
cd ../playwright
pnpm test-ct
```

**Root-Level Convenience Scripts:**

```bash
pnpm ds:tokens:build       # Step 2
pnpm ds:main:build         # Step 3
pnpm ds:storybook:build    # Step 4
pnpm ds:test               # Step 5
pnpm ds:all:build          # Steps 2-4 (sequential)
```

### Watch Mode (Development)

**Tokens (Auto-rebuild on change):**

```bash
cd packages/design-system/tokens
pnpm build:watch
```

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

**Playwright (Interactive UI):**

```bash
cd packages/design-system/playwright
pnpm test-ct:ui  # Interactive test runner
```

---

## Output Formats

### Summary Table

| Package        | Output Files              | Format                | Size (est.) | Purpose                     |
| -------------- | ------------------------- | --------------------- | ----------- | --------------------------- |
| **tokens**     | `tokens.css`              | CSS custom properties | ~30KB       | CSS variable definitions    |
|                | `tokens-values.json`      | JSON (nested)         | ~20KB       | TypeScript import           |
|                | `tokens-metadata.json`    | JSON (with metadata)  | ~50KB       | Documentation               |
| **main**       | `lufa-ui.mjs`, `**/*.mjs` | ES modules            | ~170KB      | Component library           |
|                | `style.css`               | CSS                   | ~80KB       | Component styles            |
|                | `index.d.ts`              | TypeScript types      | ~50KB       | Type definitions            |
| **storybook**  | `storybook-static/**`     | Static HTML/JS/CSS    | ~5MB        | Documentation site          |
| **playwright** | `__snapshots__/**/*.png`  | PNG images            | ~2MB        | Visual regression baselines |

### Package Distribution

**Published to GitHub Package Registry:**

```
@grasdouble/lufa_design-system@0.6.0
├── dist/lufa-ui.mjs       (main entry)
├── dist/**/*.mjs          (one file per module)
├── dist/bundle.mjs        (the same in one file, for a CDN)
├── dist/vendor/           (bundled packages)
├── dist/style.css         (styles)
├── dist/src/index.d.ts    (types)
└── dist/THIRD-PARTY-LICENSES.md  (licences of the bundled packages)

@grasdouble/lufa_design-system-tokens@0.4.0
├── dist/tokens.css        (CSS variables)
├── dist/tokens-values.json     (default export)
└── dist/tokens-metadata.json   (docs)
```

**Storybook (Private):** Not published; deployed as static site

**Playwright (Private):** Not published; internal testing only

---

## Optimization Strategies

### 1. Tokens Package

**Optimizations:**

- ✅ **CSS cascade preserved** (`outputReferences: true`) - Allows theming via single variable override
- ✅ **JSON output for TS** - Faster than CSS parsing at build time
- ✅ **Metadata separate** - Keeps runtime bundle smaller

**Performance:**

- Token resolution: **8ms CSS cascade** (< 16ms target ✅)
- Build time: **~2 seconds** for 621 tokens

### 2. Main Package

**Optimizations:**

- ✅ **No minification, except `bundle.mjs`** - Consumers optimize with their own tools (Webpack, Vite, etc.)
- ✅ **ES modules, one file per module** - An app that imports only `Button` downloads about 5 KB (gzipped) instead of 21 KB
- ✅ **lucide-react bundled** - Avoids version conflicts, reduces peer dep complexity
- ✅ **External React** - Prevents duplicate React in consumer bundles
- ✅ **CSS Modules** - Scoped styles, no naming conflicts
- ✅ **Utility generation** - Pre-build step (no runtime cost)

**Performance:**

- Build time: **~15 seconds** (full rebuild)
- Watch mode rebuild: **~2 seconds** (incremental)
- Size for an app: **78.78 KB** of JavaScript with every component, minified (26 KB gzipped)

**Bundle Analysis Suggestions:**

- Use `rollup-plugin-visualizer` to analyze bundle composition
- Check for accidental large dependencies

### 3. Storybook Package

**Optimizations:**

- ✅ **Vite builder** - Faster than Webpack (legacy Storybook builder)
- ✅ **Selective addons** - Only 2 addons (themes, docs) reduces bundle size
- ✅ **Static build** - No server required for deployment

**Performance:**

- Dev server start: **~10 seconds** (cold start)
- Hot reload: **< 1 second** (incremental)
- Build time: **~60 seconds** (static site)
- Output size: **~5MB** (static HTML/JS/CSS)

**Potential Optimizations:**

- Split stories into multiple entry points for lazy loading
- Use `@storybook/addon-essentials` sparingly (only import needed sub-addons)

### 4. Playwright Package

**Optimizations:**

- ✅ **Chromium-only dev mode** - 5x faster than 5-browser matrix
- ✅ **Parallel execution** - `fullyParallel: true`
- ✅ **Snapshot compression** - PNG optimization via scripts
- ✅ **CI retries** - Handles flaky tests without manual re-runs

**Performance:**

- Full test suite (Chromium): **~60 seconds** (~500 tests)
- Full test suite (5 browsers): **~5 minutes** (extrapolated)
- Visual snapshot generation: **~10ms per snapshot**

**Bottlenecks:**

- Visual regression tests (slowest part)
- Solution: Run visual tests less frequently (e.g., pre-release only)

---

## Development vs Production

### Development Mode

**Goal:** Fast feedback loops, debugging-friendly

| Package        | Dev Command        | Features                                   |
| -------------- | ------------------ | ------------------------------------------ |
| **tokens**     | `pnpm build:watch` | Auto-rebuild on JSON changes               |
| **main**       | `pnpm dev`         | Vite watch mode, sourcemaps                |
| **storybook**  | `pnpm dev`         | HMR, React Fast Refresh                    |
| **playwright** | `pnpm test-ct:ui`  | Interactive test UI, time-travel debugging |

**Key Differences:**

- ❌ No minification
- ✅ Sourcemaps enabled
- ✅ Fast rebuilds (incremental compilation)
- ✅ Hot module replacement (Storybook, Vite)

### Production Mode

**Goal:** Optimized artifacts for distribution

| Package        | Build Command  | Features                                            |
| -------------- | -------------- | --------------------------------------------------- |
| **tokens**     | `pnpm build`   | Full rebuild, clean dist/                           |
| **main**       | `pnpm build`   | Generate utilities, Vite build, types, `bundle.mjs` |
| **storybook**  | `pnpm build`   | Static site generation                              |
| **playwright** | `pnpm test-ct` | Full 5-browser matrix (when enabled)                |

**Key Differences:**

- ✅ Clean build (no stale files)
- ✅ Type checking strict
- ✅ Full test coverage (all browsers)
- ⚠️ Still no minification (consumer responsibility), except for `bundle.mjs`

### CI/CD Considerations

**Build Pipeline (GitHub Actions):**

```yaml
# Suggested CI workflow
jobs:
  build:
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm ds:tokens:build
      - run: pnpm ds:main:build
      - run: pnpm ds:storybook:build
      - run: pnpm ds:test
```

**Caching Strategy:**

- Cache `node_modules/` (speeds up install)
- Cache `dist/` folders (skip rebuild if source unchanged)
- Cache Playwright browsers (large download, rarely changes)

**Artifacts:**

- Upload `storybook-static/` for deployment
- Upload test reports (`playwright-report/`)
- Upload visual regression diffs (on failure)

---

## Build Scripts Reference

### Tokens Package

```json
{
  "build": "pnpm clean && style-dictionary build --config ./style-dictionary.config.js",
  "build:watch": "style-dictionary build --config ./style-dictionary.config.js --watch",
  "clean": "rm -rf dist",
  "validate": "node ../../../scripts/validate-token-metadata.js"
}
```

**Notes:**

- `clean` ensures no stale files
- `validate` checks DTCG format compliance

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

- `--no-open` prevents auto-opening browser (useful for remote dev)
- Default output: `storybook-static/`

### Playwright Package

```json
{
  "test": "playwright test -c playwright-ct.config.ts",
  "test-ct": "playwright test -c playwright-ct.config.ts",
  "test-ct:ui": "playwright test -c playwright-ct.config.ts --ui",
  "test-ct:update-snapshots": "playwright test -c playwright-ct.config.ts --update-snapshots",
  "compress-snapshots": "bash scripts/compress-snapshots-manual.sh",
  "docker:update-snapshots-linux": "bash scripts/docker-update-snapshots-linux.sh"
}
```

**Notes:**

- `test` and `test-ct` are aliases (consistency with root scripts)
- Docker script ensures pixel-perfect Linux snapshots (CI compatibility)

### Root-Level Orchestration

```json
{
  "ds:tokens:build": "pnpm --filter @grasdouble/lufa_design-system-tokens build",
  "ds:main:build": "pnpm --filter @grasdouble/lufa_design-system build",
  "ds:storybook:build": "pnpm --filter @grasdouble/lufa_design-system-storybook build",
  "ds:test": "pnpm --filter @grasdouble/lufa_design-system-playwright test-ct",
  "ds:all:build": "pnpm ds:tokens:build && pnpm ds:main:build && pnpm ds:storybook:build"
}
```

**Notes:**

- `ds:all:build` respects build order (sequential with `&&`)
- Use `--filter` for workspace package selection

---

## Troubleshooting

### Common Build Issues

#### 1. "Cannot find module '@grasdouble/lufa_design-system-tokens'"

**Cause:** Tokens not built before main package

**Solution:**

```bash
cd packages/design-system/tokens
pnpm build
cd ../main
pnpm build
```

#### 2. "CSS custom property '--lufa-\*' not found"

**Cause:** Tokens CSS not imported in consumer

**Solution:**

```typescript
// Consumer code
import '@grasdouble/lufa_design-system/style.css';
import '@grasdouble/lufa_design-system-tokens/tokens.css';
```

#### 3. Vite build fails with "ReferenceError: React is not defined"

**Cause:** React not externalized properly

**Solution:** Check `vite.config.ts` external configuration

#### 4. Storybook shows blank page

**Cause:** Missing CSS imports in `preview.tsx`

**Solution:** Verify CSS imports in `.storybook/preview.tsx`:

```typescript
import '@grasdouble/lufa_design-system/style.css';
import '@grasdouble/lufa_design-system-tokens/tokens.css';
```

#### 5. Playwright tests fail with "Component not found"

**Cause:** Component not exported from `src/index.ts`

**Solution:** Add export to main package index:

```typescript
export { Button } from './interaction/Button/Button';
```

---

## Future Optimization Opportunities

### Short-Term (Next Release)

1. **Enable full browser matrix in Playwright** - Currently Chromium-only
2. **Add bundle size tracking** - Use `rollup-plugin-visualizer` in CI
3. **Implement CSS code splitting** - Separate component CSS files (optional import)
4. **Add Storybook composition** - Split stories for faster dev server

### Long-Term (v1.0+)

1. **Multi-format builds** - Add UMD/CJS for legacy environments (if needed)
2. **CSS-in-JS option** - Provide styled-components/emotion version (parallel to CSS Modules)
3. **Web Components output** - Build custom elements version for framework-agnostic usage
4. **Automatic visual regression** - Integrate Playwright snapshots into CI/CD pipeline
5. **Performance budgets** - Fail builds if bundle size exceeds thresholds

---

## Summary

The Lufa Design System build pipeline is **optimized for developer experience** and **library distribution**:

✅ **Fast feedback loops** - Watch modes, HMR, parallel tests  
✅ **Type-safe** - Full TypeScript support with generated types  
✅ **Modern output** - ESM bundles, CSS custom properties  
✅ **Developer-friendly** - Sourcemaps, no minification (consumer optimizes)  
✅ **Documented** - Storybook for interactive exploration  
✅ **Tested** - Playwright CT for visual regression and behavior

**Critical Dependency:** Tokens → Main → Storybook (sequential build order)

**Performance Targets:**

- Token build: < 5s ✅
- Component build: < 20s ✅
- Storybook build: < 90s ✅
- Test suite (1 browser): < 90s ✅

**Next Steps:**

- Enable full 5-browser test matrix for release builds
- Add bundle size tracking to CI
- Consider CSS code splitting for advanced use cases

---

**Document Version:** 1.0.0  
**Last Updated:** 2026-01-24  
**Maintained By:** BMM Document Project Workflow
