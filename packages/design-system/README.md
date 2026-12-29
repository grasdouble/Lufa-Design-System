# Lufa Design System

A modern, token-based design system built with React, TypeScript, and Style Dictionary.

## 📚 Documentation

**📖 Comprehensive documentation available in [`_docs/`](./_docs/index.md)**

### Quick Links

| Document                                                       | Purpose                           | Audience                |
| -------------------------------------------------------------- | --------------------------------- | ----------------------- |
| **[Documentation Index](./_docs/index.md)**                    | Master navigation                 | Everyone                |
| **[Overview](./_docs/overview.md)**                            | Project introduction              | Everyone                |
| **[Architecture](./_docs/architecture.md)**                    | System design & principles        | Architects, Developers  |
| **[Development Guide](./_docs/development-guide.md)**          | Setup, workflows, troubleshooting | Developers              |
| **[Token Architecture](./tokens/_docs/ARCHITECTURE.md)**       | 4-level token system              | Designers, Developers   |
| **[Component Inventory](./main/_docs/component-inventory.md)** | Available components              | Developers, Designers   |
| **[Build Configuration](./_docs/build-configuration.md)**      | Build pipeline details            | DevOps, Build Engineers |
| **[Testing Guide](./docusaurus/docs/guides/testing.md)**       | Playwright CT approach            | QA, Developers          |
| **[Story Guide](./storybook/_docs/story-guide.md)**            | Documentation patterns            | Docs Writers            |

### Learning Paths

- **New Developer?** → [Overview](./_docs/overview.md) → [Development Guide](./_docs/development-guide.md) → [Component Inventory](./main/_docs/component-inventory.md)
- **Designer?** → [Token Architecture](./tokens/_docs/ARCHITECTURE.md) → [Component Inventory](./main/_docs/component-inventory.md) → Storybook
- **Architect?** → [Architecture](./_docs/architecture.md) → [Token Architecture](./tokens/_docs/ARCHITECTURE.md) → [Build Configuration](./_docs/build-configuration.md)

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Build tokens, themes, main, Storybook and Docusaurus (required first time)
pnpm ds:all:build

# Start development
pnpm ds:storybook:dev  # Storybook on http://localhost:6006
pnpm ds:all:dev        # Main in watch mode, Storybook and Docusaurus
```

See **[Development Guide](./_docs/development-guide.md)** for detailed instructions.

## 📦 Packages

| Package                         | Description                             | Published |
| ------------------------------- | --------------------------------------- | --------- |
| **[tokens](./tokens/)**         | Design tokens (4 levels, DTCG format)   | Yes       |
| **[main](./main/)**             | React components library                | Yes       |
| **[themes](./themes/)**         | Theme stylesheets                       | Yes       |
| **[cli](./cli/)**               | Theme templates and validation          | Yes       |
| **[storybook](./storybook/)**   | Interactive component documentation     | No        |
| **[docusaurus](./docusaurus/)** | Documentation site (guides and API)     | No        |
| **[playwright](./playwright/)** | Component testing suite (Playwright CT) | No        |

The version of each package is in its `package.json`.

## 🧩 Contents

- **Components**: full list by category in [Exported Components](./_docs/architecture.md#41-exported-components), descriptions in the [component inventory](./main/_docs/component-inventory.md)
- **Tokens**: counts by level in the [tokens README](./tokens/README.md)
- **Themes**: list in the [themes README](./themes/README.md)
- **Tests**: browsers and projects in [`playwright-ct.config.ts`](./playwright/playwright-ct.config.ts)

## 🎯 Key Features

- **Token-Based Design** - 4-level cascade (primitives → core → semantic → component)
- **Themes and Modes** - Each theme has a light, a dark and a high-contrast mode
- **Type-Safe** - TypeScript types in the package
- **Accessible** - WCAG 2.1 AA as the target, with `axe-core` tests on every component
- **Polymorphic Components** - `as` prop on the layout and text components
- **Tree-Shakeable** - An app downloads only the components it imports
- **Tested** - Playwright component tests in Chromium, and in WebKit and Firefox for the specs that depend on the browser

## 🤝 Contributing

See **[Development Guide > Git Workflow](./_docs/development-guide.md#git-workflow)** for contribution guidelines.

## 📝 License

MIT
