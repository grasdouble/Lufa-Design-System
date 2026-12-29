# Lufa Design System - Documentation Index

Links to the documents of the design system, by document, by role and by task.

---

## Documents

| Document                                                        | Content                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| **[Project Overview](./overview.md)**                           | Short introduction, how to start and to use the packages |
| **[Development Policies](./development-policies.md)**           | Rules for changes, tests and tokens                      |
| **[Architecture](./architecture.md)**                           | Principles, tokens, theming, components, quality gates   |
| **[Architecture Decision Records](./adrs/README.md)**           | The accepted decisions, with their context               |
| **[Development Guide](./development-guide.md)**                 | Setup, workflows, tests, releases, troubleshooting       |
| **[Build Configuration](./build-configuration.md)**             | Build of each package, outputs, workflows                |
| **[Source Tree](./source-tree.md)**                             | Folders and entry points of each package                 |
| **[Token Architecture](../tokens/_docs/ARCHITECTURE.md)**       | Token levels, naming, format                             |
| **[Component Inventory](../main/_docs/component-inventory.md)** | Description of some components                           |
| **[Testing Guide](../docusaurus/docs/guides/testing.md)**       | Component tests, accessibility, screenshots              |
| **[Playwright README](../playwright/README.md)**                | Projects, commands, snapshot guides                      |
| **[Story Writing Guide](../storybook/_docs/story-guide.md)**    | Storybook stories                                        |
| **[AI Instructions](./ai-instructions/index.md)**               | Rules for AI agents, by type of task                     |

---

## By Role

**Developer of the design system**

1. [Project Overview](./overview.md)
2. [Development Policies](./development-policies.md)
3. [Development Guide](./development-guide.md)
4. [Source Tree](./source-tree.md)
5. [Architecture](./architecture.md)

**Designer**

1. [Project Overview](./overview.md)
2. [Token Architecture](../tokens/_docs/ARCHITECTURE.md)
3. [Themes](../themes/README.md)
4. Storybook: `pnpm ds:storybook:dev`, then `http://localhost:6006`

**Build and CI**

1. [Build Configuration](./build-configuration.md)
2. [Playwright CI/CD](../playwright/_docs/ci-cd.md)
3. [Development Guide > Troubleshooting](./development-guide.md#troubleshooting)

---

## By Task

### Add a component

1. [Architecture > Adding New Interactions](./architecture.md#111-adding-new-interactions) - Files and steps
2. [AI Instructions > React Components](./ai-instructions/components.md) - Coding rules
3. [Story Writing Guide](../storybook/_docs/story-guide.md) - Storybook story
4. [Testing Guide](../docusaurus/docs/guides/testing.md) - Component tests
5. [Development Guide > Release Process](./development-guide.md#release-process) - Changeset

**Example:** [Component Inventory > Button](../main/_docs/component-inventory.md#6-button---interactive-action-element)

### Change or add a token

1. [Token Architecture](../tokens/_docs/ARCHITECTURE.md) - Where a token belongs
2. [Token Architecture > Adding New Tokens](../tokens/_docs/ARCHITECTURE.md#adding-new-tokens--checklist) - Checklist
3. [Build Configuration > Tokens Package](./build-configuration.md#tokens-package) - Build

After the change, run `pnpm ds:tokens:build`, then `pnpm ds:main:build`.

### Create a theme

1. [Architecture > Custom Theme Creation](./architecture.md#35-custom-theme-creation) - Template and validation
2. [Themes README](../themes/README.md) - How a theme applies
3. [CLI README](../cli/README.md) - Commands

### Fix a build

1. [Build Configuration > Troubleshooting](./build-configuration.md#troubleshooting)
2. [Development Guide > Troubleshooting](./development-guide.md#troubleshooting)

| Problem                                                    | Cause                                                    | Solution                                                |
| ---------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| A package cannot resolve `@grasdouble/lufa_design-system*` | The package it imports is not built                      | Build tokens, themes and main, in this order            |
| The `--lufa-*` variables have no value                     | No `data-theme` on the page, or `style.css` not imported | Set `data-theme=""` on `<html>`, and import `style.css` |
| Storybook or the tests do not see a component              | Not exported, or main not built after the change         | Export it from its category, run `pnpm ds:main:build`   |

### Update the visual snapshots

1. [Testing Guide > Visual Regression](../docusaurus/docs/guides/testing.md#visual-regression)
2. [Development Guide > Updating Visual Snapshots](./development-guide.md#updating-visual-snapshots)
3. [Automated Linux snapshots](../playwright/_docs/snapshot-update.md)

### Prepare a release

1. [Development Guide > Release Process](./development-guide.md#release-process)
2. [Development Guide > Git Workflow](./development-guide.md#git-workflow)

---

## Links

- **Repository:** [github.com/grasdouble/Lufa-Design-System](https://github.com/grasdouble/Lufa-Design-System)
- **Issues:** [GitHub Issues](https://github.com/grasdouble/Lufa-Design-System/issues)
- **Public documentation:** [lufa-design.sebastien-lemouillour.fr](https://lufa-design.sebastien-lemouillour.fr)
- **Local servers:** Storybook on `http://localhost:6006`, Docusaurus on `http://localhost:3000`
