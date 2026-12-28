[← Back to Design System Overview](../README.md)

# @grasdouble/lufa_design-system

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-19.x-61DAFB?style=flat-square&logo=react)](https://react.dev)

> Production-ready React component library with accessibility, theming, and full TypeScript support

**Part of the [Lufa Design System](../README.md)** - Layer 3: React Components

## Overview

The Lufa Design System provides a comprehensive set of React components for building modern web applications. Built on a foundation of design tokens and primitives, it ensures visual consistency while maintaining flexibility.

### Features

- **Accessible** - WCAG 2.1 AA compliant with comprehensive ARIA support
- **Type-Safe** - Full TypeScript definitions with strict mode
- **Themeable** - Token-based system with dark mode support
- **Composable** - Flexible component composition patterns
- **Tested** - Component tests with Playwright
- **Documented** - Interactive Storybook examples

## Installation

The package is published on GitHub Packages, which needs the `@grasdouble` registry line in `.npmrc` and a token with the `read:packages` scope (passed through `GITHUB_TOKEN`, never committed). A `401 Unauthorized` means the token is missing or lacks access.

```bash
pnpm add @grasdouble/lufa_design-system
```

See the [installation guide](../docusaurus/docs/getting-started/installation.md) for the full setup.

## Quick Start

```tsx
import '@grasdouble/lufa_design-system/style.css';

import { Box, Button, Stack, Text } from '@grasdouble/lufa_design-system';

function App() {
  return (
    <Box padding="comfortable">
      <Stack direction="vertical" spacing="default">
        <Text variant="h2">Welcome to Lufa</Text>
        <Text variant="body">Build amazing applications with our design system.</Text>
        <Button variant="primary" size="md">
          Get Started
        </Button>
      </Stack>
    </Box>
  );
}
```

## Component Categories

Components are grouped by role. Explore them with props and examples in [Storybook](http://localhost:6006).

- **Foundation** - Box, Stack, Cluster, Flex, Grid, Container, Center, Bleed, AspectRatio, Divider
- **Content** - Text, Icon (names typed as `IconName`), Badge, Link, Table
- **Feedback** - Alert, Spinner, Toaster
- **Interaction** - Button, IconButton, Input, Textarea, Select, Checkbox, RadioGroup (with Radio), Switch, Label, FormField, Accordion
- **Overlay** - Modal, Popover, Tooltip, DropdownMenu
- **Composition** - Card
- **Navigation** - Breadcrumb, DotNav, Pagination, Tabs
- **Utility** - Portal, VisuallyHidden

## Design System Layers

The design system follows a three-layer architecture:

1. **Primitives** - Raw, non-semantic values (pixels, milliseconds)
2. **[Tokens](../tokens/)** - Semantic design decisions mapped from primitives
3. **Components** - React components consuming tokens (this package)

[Learn more about the architecture →](../_docs/architecture.md)

## Theming

Theming system is token-based and ready for theme swapping:

```css
/* Only needed when using token variables without the components: style.css already includes tokens.css */
@import '@grasdouble/lufa_design-system-tokens/tokens.css';

/* Components automatically use CSS custom properties */
.my-component {
  color: var(--lufa-semantic-ui-text-primary);
  background: var(--lufa-semantic-ui-background-page);
}
```

**Theme variants** are available in `@grasdouble/lufa_design-system-themes`, one CSS file per theme.

See [Token Architecture](../tokens/_docs/ARCHITECTURE.md) for details.

## Development

```bash
# Install dependencies
pnpm install

# Start development mode
pnpm ds:main:dev

# Build package
pnpm ds:main:build

# Run component tests (from the repository root)
pnpm ds:playwright:ci

# Lint and format
pnpm ds:main:lint
pnpm ds:main:prettier:check
```

## Related Packages

| Package                                             | Description                    |
| --------------------------------------------------- | ------------------------------ |
| [@grasdouble/lufa_design-system-tokens](../tokens/) | Semantic design tokens         |
| [@grasdouble/lufa_design-system-themes](../themes/) | Theme variants                 |
| [Storybook](../storybook/)                          | Interactive component explorer |
| [Documentation](../docusaurus/)                     | Comprehensive guides           |

## Resources

- [Component Documentation](../docusaurus/)
