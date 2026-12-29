# Lufa Design System - Project Overview

Short introduction to the design system: what it contains, how to start it, and where to read more.

---

## Quick Facts

| Attribute              | Value                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| **Project Name**       | Lufa Design System                                                                                      |
| **Type**               | React component library, with its design tokens and themes                                              |
| **Version**            | One version per package, in its `package.json` and its `CHANGELOG.md`                                   |
| **License**            | MIT                                                                                                     |
| **Repository**         | [github.com/grasdouble/Lufa-Design-System](https://github.com/grasdouble/Lufa-Design-System) (monorepo) |
| **Package Registry**   | GitHub Packages, `@grasdouble` scope                                                                    |
| **Primary Maintainer** | Sebastien Le Mouillour ([@noofreuuuh](https://github.com/noofreuuuh))                                   |

---

## What is Lufa Design System?

Lufa Design System is a **token-based React component library**. The components are grouped by role, and take their styles from a **four-level token system**.

### Purpose

1. **Consistency** - One source for the UI patterns of the Lufa applications
2. **Efficiency** - Reusable, tested components
3. **Quality** - WCAG 2.1 AA as the target, with accessibility and visual regression tests

### Current State

| Subject        | Where to find it                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Components** | Full list in [Architecture > Exported Components](./architecture.md#41-exported-components), descriptions in the [inventory](../main/_docs/component-inventory.md) |
| **Tokens**     | Counts by level in the [tokens README](../tokens/README.md), and in `tokens/dist/token-statistics.json` after a build                                              |
| **Themes**     | List in the [themes README](../themes/README.md)                                                                                                                   |
| **Tests**      | Projects in `playwright/playwright-ct.config.ts`, specs in `playwright/src/`                                                                                       |

---

## Key Features

### 1. Token-Driven Styling

The styles of the components use semantic and component tokens. `pnpm ds:main:validate:components` reports hard-coded values, except the ones listed with their reason in `main/scripts/validate-components/exceptions.mjs`.

```tsx
<Button variant="primary" size="md">
  Click me
</Button>

// In Button.module.css:
// padding-left: var(--lufa-semantic-ui-spacing-default);
// background-color: var(--lufa-component-button-type-solid-variant-primary-background-default);
```

**Theming Support:**

- **Themes**: the default one, and one CSS file per theme in the themes package
- **Modes**: light, dark and high-contrast, in every theme
- **Runtime switching**: change the `data-theme` and `data-mode` attributes, or use the `useTheme` hook

```html
<!-- data-theme selects the brand, data-mode the light, dark or high-contrast colors -->
<html lang="en" data-theme="ocean" data-mode="dark"></html>
```

The default theme is an empty `data-theme`. Without this attribute, no token applies.

### 2. Composition

Build larger parts of a page from the components:

```tsx
<Button iconLeft="check">Save Changes</Button>

<Card as="article">
  <Stack spacing="default">
    <Text as="h2" variant="h3">
      Card Title
    </Text>
    <Text>Card content</Text>
  </Stack>
</Card>
```

The layout and text components accept an `as` prop, to choose the HTML element.

### 3. Type-Safe API

The package contains its TypeScript types.

```tsx
import type { ButtonProps } from '@grasdouble/lufa_design-system';
import { Button } from '@grasdouble/lufa_design-system';

const save: ButtonProps = {
  appearance: 'outline', // 'solid' | 'outline' | 'ghost'
  variant: 'primary', // 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'neutral'
  size: 'md', // 'sm' | 'md' | 'lg'
};

export const SaveButton = () => <Button {...save}>Save</Button>;
```

### 4. Visual Regression Testing

The `Visual Regression` tests compare the components with stored screenshots, in the light and dark modes, in Chromium only. Not every component has one.

```bash
# Run all tests, with visual regression
pnpm ds:playwright:ci

# Update the screenshots after a design change
pnpm ds:playwright:update-snapshots
```

### 5. Interactive Documentation

- **Storybook** shows each component with controls for its props, and has a selector for the theme and the mode
- **Docusaurus** has the guides, the API of the components and a playground

---

## Technology Stack

| Technology           | Purpose               |
| -------------------- | --------------------- |
| **React** 19         | UI framework          |
| **TypeScript**       | Type safety           |
| **CSS Modules**      | Scoped styling        |
| **Style Dictionary** | Token transformation  |
| **Vite**             | Library build         |
| **Playwright**       | Component testing     |
| **Storybook**        | Component explorer    |
| **Docusaurus**       | Documentation site    |
| **pnpm**             | Workspace and scripts |
| **Changesets**       | Versions and releases |

The exact versions are in the `package.json` of each package.

---

## Architecture Overview

### Monorepo Structure

```
packages/design-system/
├── tokens/       Design tokens (JSON) and their build
├── themes/       Theme stylesheets
├── main/         React components and hooks
├── cli/          Theme templates and validation
├── storybook/    Component explorer
├── docusaurus/   Documentation site
└── playwright/   Component tests
```

`main` includes the CSS of `tokens`, so tokens must be built first. See [Build Order Dependency](./build-configuration.md#build-order-dependency).

### Component Categories

Each category is a folder of `main/src/`:

| Category        | Role                               | Example                  |
| --------------- | ---------------------------------- | ------------------------ |
| **foundation**  | Layout and structure               | Box, Stack, Grid         |
| **content**     | Text, icons and other content      | Text, Icon, Table        |
| **feedback**    | Status messages                    | Alert, Toaster           |
| **interaction** | Actions and form controls          | Button, Input, FormField |
| **overlay**     | Content above the page             | Modal, Tooltip, Popover  |
| **composition** | Patterns that group content        | Card                     |
| **navigation**  | Movement between pages or sections | Breadcrumb, Tabs         |
| **utility**     | Technical helpers                  | Portal, VisuallyHidden   |

### Four-Level Token System

```
Level 4: Component Tokens → component/button.json, component/input.json
Level 3: Semantic Tokens  → semantic/ui/spacing.json
Level 2: Core Tokens      → core/color/colors-brand.json, core/color/colors-neutral.json
Level 1: Primitives       → primitives/color.json, primitives/spacing.json
```

**Primitive tokens are immutable.** Modes and themes change the three other levels, never the primitives.

See [Token Architecture](./architecture.md#2-token-architecture), [Theming System](./architecture.md#3-theming-system) and the [ADRs](./adrs/README.md) for the details and the decisions.

---

## Getting Started

### Work on the Design System

The versions of Node.js and pnpm are in `.tool-versions`, at the root of the repository.

```bash
# Install dependencies
pnpm install

# Build tokens, themes, main, Storybook and Docusaurus
pnpm ds:all:build

# Start Storybook on http://localhost:6006
pnpm ds:storybook:dev

# Run the component tests
pnpm ds:playwright:ci
```

The [Development Guide](./development-guide.md) has the other commands and the workflow.

### Use the Design System

```bash
# Needs the @grasdouble GitHub Packages registry and a token: see the installation guide
pnpm add @grasdouble/lufa_design-system
```

Set `data-theme` on `<html>`, import the styles once, then use the components. `style.css` already includes the tokens.

```tsx
import { Box, Button, Stack, Text } from '@grasdouble/lufa_design-system';

import '@grasdouble/lufa_design-system/style.css';

function App() {
  return (
    <Box padding="comfortable">
      <Stack spacing="default">
        <Text as="h1" variant="h1">
          Welcome to Lufa
        </Text>
        <Button variant="primary" onClick={() => alert('Hello!')}>
          Click me
        </Button>
      </Stack>
    </Box>
  );
}
```

See the [installation guide](../docusaurus/docs/getting-started/installation.md) and the [theming guide](../docusaurus/docs/getting-started/theming.md).

---

## Testing Strategy

The tests run with Playwright Component Testing, in real browsers:

- **Behavior**: rendering, props, mouse and keyboard
- **Accessibility**: roles, names, focus, and `axe-core` on every component in the three modes of the default theme
- **Visual regression**: screenshots in Chromium, light and dark

Firefox and WebKit run only the specs whose behavior depends on the browser. See the [testing guide](../docusaurus/docs/guides/testing.md) and [Playwright Package](./build-configuration.md#playwright-package).

---

## Performance

CI measures the size of the main package and its build time, and fails above the budgets of `.github/actions/design-system-performance-budgets/budgets.json`. An app downloads only the components it imports. See [Optimization Strategies](./build-configuration.md#optimization-strategies).

---

## Accessibility

The target is WCAG 2.1 AA:

- Color contrast of at least 4.5:1 for text, and 7:1 in the high-contrast mode
- Keyboard navigation and visible focus indicators
- Semantic HTML, with ARIA attributes where they are needed
- An accessibility contract in the JSDoc of each component

**Automated checks:** the Playwright tests above, and the CLI, which checks the contrast of the default theme on CI. The components have not been tested with a screen reader.

---

## Roadmap

These items are not done:

- [ ] Mobile viewports in the Playwright tests
- [ ] Form composition, on top of `FormField` and the form controls
- [ ] Custom theme builder. The CLI already creates a theme template and validates it
- [ ] Web Components output (framework-agnostic)
- [ ] Figma plugin (sync tokens with design)
- [ ] CSS-in-JS variant (styled-components/emotion)

[Future Optimization Opportunities](./build-configuration.md#future-optimization-opportunities) lists the ideas for the build.

---

## Contributing

1. Create a branch, then make the change with its tests, its story and its documentation
2. Run `pnpm ds:all:lint`, `pnpm ds:all:typecheck` and `pnpm ds:playwright:ci`
3. Add a changeset with `pnpm changeset`
4. Commit with the conventional commit format, and open a pull request

See the [contributing guide](../docusaurus/docs/guides/contributing.md) and [Git Workflow](./development-guide.md#git-workflow).

---

## Documentation Resources

| Resource                                                           | Purpose                                      |
| ------------------------------------------------------------------ | -------------------------------------------- |
| [Documentation Index](./index.md)                                  | All the documents                            |
| [Architecture](./architecture.md)                                  | Principles, token system, theming, decisions |
| [Development Guide](./development-guide.md)                        | Setup and workflows                          |
| [Build Configuration](./build-configuration.md)                    | Build, outputs, CI                           |
| [Token Architecture](../tokens/_docs/ARCHITECTURE.md)              | Token levels and conventions                 |
| [Component Inventory](../main/_docs/component-inventory.md)        | Description of the components                |
| [Story Guide](../storybook/_docs/story-guide.md)                   | Story authoring                              |
| [Documentation site](https://lufa-design.sebastien-lemouillour.fr) | Public guides and API                        |

**Local servers:** Storybook on `http://localhost:6006`, Docusaurus on `http://localhost:3000`.

**Questions and bugs:** [GitHub Issues](https://github.com/grasdouble/Lufa-Design-System/issues)

---

## License

MIT License - see [LICENSE.md](../../../LICENSE.md)
