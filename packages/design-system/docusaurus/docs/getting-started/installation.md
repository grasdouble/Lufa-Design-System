---
id: installation
title: Installation
sidebar_label: Installation
description: Install and configure the design system packages.
sidebar_position: 1
---

# Installation

## Package Installation

The packages are published on GitHub Packages, not on npmjs.com. GitHub Packages requires authentication for every install, even for public packages, so two setup steps come first.

### 1. Map the scope to GitHub Packages

Add this line to the `.npmrc` at the root of your project:

```ini title=".npmrc"
@grasdouble:registry=https://npm.pkg.github.com
```

### 2. Authenticate with a token

Create a GitHub personal access token with the `read:packages` scope. Export it as an environment variable and reference it in `.npmrc`:

```ini title=".npmrc"
@grasdouble:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
export GITHUB_TOKEN=<your token>
```

:::warning Never commit a real token
Keep token values out of `.npmrc` and out of version control. Pass the token only through the environment or your CI secret store.
:::

A `401 Unauthorized` response from `npm.pkg.github.com` means the registry rejected the request: the token is missing or not exported in the current shell, it has expired, it lacks the `read:packages` scope, or its account has no access to the `grasdouble` packages.

### 3. Install

```bash
pnpm add @grasdouble/lufa_design-system
# or
npm install @grasdouble/lufa_design-system
# or
yarn add @grasdouble/lufa_design-system
```

Install only `@grasdouble/lufa_design-system`; it brings `@grasdouble/lufa_design-system-tokens` with it. Add `@grasdouble/lufa_design-system-themes` only if you want the bundled theme CSS. `lucide-react` is bundled into the package build, so you do not install it.

## CSS Import

Import the design system CSS in your application's entry point:

```tsx title="src/main.tsx"
import '@grasdouble/lufa_design-system/style.css';
```

## Theme Attributes

Generated token CSS is scoped to the `data-theme` attribute: the default theme and light mode tokens match `[data-theme]`, and dark or high-contrast tokens match `[data-theme][data-mode='…']`. The default theme uses an empty `data-theme` value. Choose one setup:

- **Static, without `useTheme`:** set both attributes on `<html>`. Nothing else writes them.

  ```html
  <html lang="en" data-theme="" data-mode="light"></html>
  ```

- **With `useTheme`:** set only `data-theme` on `<html>`, and let the hook write `data-mode`. Light tokens already match `[data-theme]`, so the first paint is styled.

  ```html
  <html lang="en" data-theme=""></html>
  ```

  Do not set `data-mode` here: `initializeThemeController` treats an existing `data-mode` as an explicit mode, so `mode: 'auto'` would stay on light.

See [Theming](./theming) for the hook.

## Basic Usage

Import and use components in your application:

```tsx title="src/App.tsx"
import { Box, Stack, Text } from '@grasdouble/lufa_design-system';

function App() {
  return (
    <Box padding="default" background="surface">
      <Stack direction="vertical" spacing="comfortable">
        <Text variant="h2">Welcome to Lufa Design System</Text>
        <Text>A modern, accessible design system built with React.</Text>
      </Stack>
    </Box>
  );
}
```

## TypeScript Support

The package includes full TypeScript type definitions. No additional `@types` packages are needed.

```tsx
import type { BoxProps, StackProps, TextProps } from '@grasdouble/lufa_design-system';
```

## Next Steps

- [Component Overview](/docs/components/overview) - Explore available components
- [Design Tokens](/docs/tokens/colors) - Learn about the design token system
- [Theming Guide](/docs/getting-started/theming) - Customize the design system
- [Bundlers and Next.js](/docs/getting-started/bundlers) - What your app downloads, and server components

:::note Work in Progress
This documentation is currently being developed. More installation guides and setup instructions will be added soon.
:::
