# Lufa Design System - Source Tree

Folders and entry points of each package. The trees show the main files only.

---

## Table of Contents

1. [Overview](#overview)
2. [Annotated Directory Tree](#annotated-directory-tree)
3. [Entry Points](#entry-points)
4. [Critical Paths](#critical-paths)
5. [Package Dependencies](#package-dependencies)
6. [Configuration Files](#configuration-files)

---

## Overview

The design system has 7 packages in `packages/design-system/`:

| Package        | Purpose                        | Published         |
| -------------- | ------------------------------ | ----------------- |
| **tokens**     | Design tokens (DTCG format)    | Yes               |
| **themes**     | One stylesheet for each theme  | Yes               |
| **main**       | React components and hooks     | Yes               |
| **cli**        | Theme templates and validation | Yes               |
| **storybook**  | Component explorer             | No, a static site |
| **docusaurus** | Documentation site             | No, a static site |
| **playwright** | Component tests                | No                |

The packages are published to GitHub Packages. For the order of the build, see [Build Order Dependency](./build-configuration.md#build-order-dependency).

---

## Annotated Directory Tree

### Tokens Package (`tokens/`)

```
tokens/
├── style-dictionary.config.js        Formats, transforms and outputs
├── src/                              Token definitions
│   ├── primitives/                   Level 1: raw values
│   ├── core/                         Level 2: color/, layout/, typography/
│   ├── semantic/                     Level 3: ui/, interactive/, typography/, elevation/, effect/, layout/
│   └── component/                    Level 4: one file per component, and shared.json
├── build/                            Code that Style Dictionary uses
│   ├── formats/  preprocessors/  transforms/  utils/
│   └── validators/                   token-consistency.js, run by validate:tokens
├── scripts/                          Merge, statistics, size check, token usage check
├── _docs/                            Token documentation
└── dist/                             Output of the build (not in Git)
```

### Themes Package (`themes/`)

```
themes/
├── src/                              One CSS file per theme
├── scripts/
│   ├── copy-themes.ts                Build: copies the themes that it lists
│   └── themes.test.ts                Compares the themes with the built tokens
└── dist/                             Output of the build (not in Git)
```

### Main Package (`main/`)

```
main/
├── vite.config.ts                    Library build
├── src/
│   ├── index.ts                      Exports each category
│   ├── style.css                     Imports tokens.css and the global CSS
│   ├── foundation/  content/  feedback/  interaction/
│   ├── overlay/  composition/  navigation/  utility/
│   ├── hooks/                        useTheme, useThemeMode, useScrollSpy
│   ├── utils/                        Shared types and helpers
│   ├── css/                          Responsive visibility and layout classes
│   └── __type-tests__/               Tests of the public types
├── scripts/
│   ├── generate-utilities.cjs        Generates the CSS of the components from their config
│   ├── build-bundle.mjs              Builds dist/bundle.mjs
│   └── validate-components.js        Checks props, accessibility contracts, styles, client directives
├── consumer-types/                   App that compiles against the published types
├── _docs/                            Component inventory
└── dist/                             Output of the build (not in Git)
```

A component has its own folder in its category:

```
interaction/Button/
├── Button.tsx                        Component and its types
├── button.utilities.config.cjs       Source of the generated CSS
├── Button.module.css                 Generated from the config
└── index.ts                          Exports the component and its types
```

Some components, such as `Card`, have no config: their `.module.css` is written by hand.

### CLI Package (`cli/`)

```
cli/
├── bin/lufa-ds-cli                   Command, runs dist/cli.js
├── src/
│   ├── cli.ts                        theme-validate and theme-template
│   ├── validators/                   Completeness, format, contrast, useless overrides
│   └── utils/                        CSS parser, cascade, contrast
├── _docs/                            Usage and options
└── dist/                             Output of the build (not in Git)
```

### Storybook Package (`storybook/`)

```
storybook/
├── .storybook/
│   ├── main.ts                       Addons and builder
│   ├── preview.tsx                   Theme and mode toolbar, story order
│   └── manager.ts                    Interface of Storybook
├── src/
│   ├── stories/                      One folder per category, and tokens/, guides/
│   ├── components/                   Story helpers and theme switcher
│   ├── constants/storyColors.ts      Colors of the stories
│   └── style.css                     Imports the components and the themes
├── _docs/                            Story guide
└── storybook-static/                 Output of the build (not in Git)
```

### Docusaurus Package (`docusaurus/`)

```
docusaurus/
├── docusaurus.config.ts              Site configuration
├── sidebars.ts                       Navigation: each new page is added here
├── docs/                             Pages: one folder per category, and guides, tokens, hooks
├── src/
│   ├── dsExamples/                   Live examples of the pages
│   ├── components/                   LiveDemoSection and other page components
│   ├── pages/                        Home page and playground
│   └── theme/ReactLiveScope/         Components available in the live code blocks
├── _docs/                            Rules for writing the pages
└── build/                            Output of the build (not in Git)
```

### Playwright Package (`playwright/`)

```
playwright/
├── playwright-ct.config.ts           Projects, timeouts, reporters
├── playwright/index.tsx              Setup of the test page
├── src/
│   ├── <category>/<Component>.spec.tsx   Tests, with their *.harness.tsx
│   ├── theming/  hooks/  utils/  documentation/
│   └── support/                      Shared helpers
├── __snapshots__/                    Reference screenshots, for macOS and Linux
├── scripts/                          Compression and Linux screenshots
└── _docs/                            Test guides
```

---

## Entry Points

### Package Entry Points

| Package        | Entry point                   | Usage                                                        |
| -------------- | ----------------------------- | ------------------------------------------------------------ |
| **tokens**     | `dist/tokens-values.json`     | `import tokens from '@grasdouble/lufa_design-system-tokens'` |
| **tokens**     | `dist/tokens.css`             | `import '@grasdouble/lufa_design-system-tokens/tokens.css'`  |
| **main**       | `dist/lufa-ui.mjs`            | `import { Button } from '@grasdouble/lufa_design-system'`    |
| **main**       | `dist/style.css`              | `import '@grasdouble/lufa_design-system/style.css'`          |
| **themes**     | `dist/<theme>.css`            | `import '@grasdouble/lufa_design-system-themes/ocean.css'`   |
| **cli**        | `bin/lufa-ds-cli`             | `pnpm exec lufa-ds-cli theme-validate my-theme.css`          |
| **storybook**  | `storybook-static/index.html` | `pnpm ds:storybook:dev`, on `http://localhost:6006`          |
| **docusaurus** | `build/index.html`            | `pnpm ds:docusaurus:dev`, on `http://localhost:3000`         |
| **playwright** | `playwright-ct.config.ts`     | `pnpm ds:playwright:ci`                                      |

The `exports` field of each `package.json` lists all the entry points.

---

## Critical Paths

### From Tokens to Components

```
tokens/src/**/*.json
  → tokens/dist/tokens.css
  → main/src/style.css imports it
  → main/dist/style.css contains the tokens and the styles of the components
```

### Changing a Component

```
main/src/interaction/Button/button.utilities.config.cjs     Styles, when the component has a config
main/src/interaction/Button/Button.tsx                      Component
playwright/src/interaction/Button.spec.tsx                  Tests
storybook/src/stories/interaction/Button.stories.tsx        Story
docusaurus/docs/interaction/Button.mdx                      Documentation
docusaurus/src/dsExamples/interaction/button.tsx            Live examples
```

The tests, Storybook and Docusaurus read `main/dist/`: run `pnpm ds:main:build` or `pnpm ds:main:dev`.

### Changing a Token

```
tokens/src/component/button.json                            Token
pnpm ds:tokens:build
pnpm ds:main:build
```

---

## Package Dependencies

```
tokens      no design system package
main        tokens
cli         tokens
themes      tokens, and cli for its validation scripts
storybook   main, themes, tokens
docusaurus  main, themes, tokens
playwright  main
```

The packages refer to each other with `workspace:^`. Some Playwright tests also import source files of cli, themes, storybook and docusaurus by their path.

The external dependencies are in the `package.json` of each package. `lucide-react` is a `devDependency` of main, because its icons are bundled in the build.

---

## Configuration Files

| Package        | File                                    | Purpose                       |
| -------------- | --------------------------------------- | ----------------------------- |
| **tokens**     | `style-dictionary.config.js`            | Outputs of the tokens         |
| **main**       | `vite.config.ts`, `tsconfig.build.json` | Library build and types       |
| **cli**        | `tsconfig.build.json`                   | TypeScript build              |
| **storybook**  | `.storybook/main.ts`                    | Addons and builder            |
| **storybook**  | `.storybook/preview.tsx`                | Decorators and toolbar        |
| **docusaurus** | `docusaurus.config.ts`                  | Site, plugins, navigation bar |
| **playwright** | `playwright-ct.config.ts`               | Projects, timeouts, reporters |

- **ESLint:** each package extends `@grasdouble/lufa_config_eslint` in its `eslint.config.mjs`
- **Prettier:** the packages use `@grasdouble/lufa_config_prettier`
- **TypeScript:** main, cli, themes and playwright extend `@grasdouble/lufa_config_tsconfig`

[Build Configuration](./build-configuration.md) describes the builds.
