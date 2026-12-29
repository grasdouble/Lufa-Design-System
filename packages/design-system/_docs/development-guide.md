# Lufa Design System - Development Guide

Setup and daily work on the design system. The exact versions of the tools are in `.tool-versions` and in the `package.json` files.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Development Environment](#development-environment)
4. [Common Workflows](#common-workflows)
5. [Package Management](#package-management)
6. [Testing](#testing)
7. [Code Quality](#code-quality)
8. [Git Workflow](#git-workflow)
9. [Release Process](#release-process)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools

| Tool        | Version          | Purpose            | Installation                       |
| ----------- | ---------------- | ------------------ | ---------------------------------- |
| **Node.js** | `.tool-versions` | JavaScript runtime | `asdf install nodejs`              |
| **pnpm**    | `.tool-versions` | Package manager    | `asdf install pnpm`                |
| **Git**     | Latest stable    | Version control    | [git-scm.com](https://git-scm.com) |

### Version Management

**Using `.tool-versions`:**

The project uses `.tool-versions` (asdf format), at the root of the repository, to lock the Node.js and pnpm versions.

**Recommended:** Use [asdf](https://asdf-vm.com) to install both pinned tools automatically.

---

## Initial Setup

### 1. Clone Repository

```bash
# HTTPS
git clone https://github.com/grasdouble/Lufa-Design-System.git
cd Lufa-Design-System

# SSH (recommended for contributors)
git clone git@github.com:grasdouble/Lufa-Design-System.git
cd Lufa-Design-System
```

### 2. Install Dependencies

```bash
# Install all packages (monorepo-wide)
pnpm install
```

**What this does:**

- Installs dependencies for all 7 design system packages
- Sets up workspace symlinks (`workspace:^` protocol)
- Installs Git hooks (Husky)
- Enables the pre-commit checks (lint-staged)

### 3. Build All Packages

```bash
# Build in correct order (tokens → themes → main → storybook → docusaurus)
pnpm ds:all:build
```

**Why this is required:**

- Tokens package generates the CSS that main includes
- Main package must be built before Storybook can import components
- Storybook and Docusaurus import the built components, themes and tokens

### 4. Verify Setup

```bash
# Check linting
pnpm ds:all:lint

# Check formatting
pnpm ds:all:prettier:check

# Install the browsers of the tests (first run, and after an update of Playwright)
pnpm --filter @grasdouble/lufa_design-system-playwright exec playwright install

# Run the component tests
pnpm ds:playwright:ci
```

**Success criteria:**

- ✅ No linting errors
- ✅ No formatting issues
- ✅ All packages build successfully

---

## Development Environment

### IDE Setup

**Recommended:** Visual Studio Code with extensions:

- **ESLint** - Real-time linting
- **Prettier** - Code formatting
- **TypeScript** - Language support
- **Playwright Test for VSCode** - Test debugging
- **GitHub Copilot** (optional) - AI assistance

The settings of the repository are in `.vscode/settings.json`: they format and fix the files on save.

### Browser DevTools

**For Storybook development:**

- Chrome DevTools (React DevTools extension recommended)
- Firefox Developer Edition (good color picker)
- Safari Web Inspector (for testing WebKit-specific issues)

---

## Common Workflows

### Starting Development Servers

#### Design System (Storybook + Watch Mode)

```bash
# Start all design system dev servers concurrently
pnpm ds:all:dev
```

**What this runs:**

- `pnpm ds:main:dev` → Vite watch mode (rebuilds components on change)
- `pnpm ds:storybook:dev` → Storybook server on http://localhost:6006
- `pnpm ds:docusaurus:dev` → Docusaurus on http://localhost:3000

**Use case:** Component development with live preview

#### Storybook Only (Fast Feedback)

```bash
# Just Storybook (fastest startup)
pnpm ds:storybook:dev
```

**When to use:**

- Prototyping component stories
- Visual regression review
- Theme testing

Storybook reads `main/dist/`: build main first, or run `pnpm ds:main:dev` in another terminal.

#### Component Testing UI

```bash
# Interactive Playwright CT UI
pnpm ds:playwright:ui
```

**Features:**

- Time-travel debugging
- Visual snapshot comparison
- Watch mode (re-run on save)
- Project selection

The components are served on port 3100.

### Building Packages

#### Full Build (Production)

```bash
# Build all design system packages
pnpm ds:all:build
```

**Order:** Tokens → Themes → Main → Storybook → Docusaurus. The CLI has its own build: `pnpm ds:cli:build`

#### Incremental Builds

```bash
# Build only tokens
pnpm ds:tokens:build

# Build only the themes
pnpm ds:themes:build

# Build only main (requires tokens built first)
pnpm ds:main:build

# Build only Storybook (requires tokens + themes + main)
pnpm ds:storybook:build
```

**Use case:** When you only changed files in one package

#### Watch Mode (Fastest Iteration)

```bash
# Watch main package (auto-rebuild on file change)
pnpm ds:main:dev
```

**How it works:**

- Vite detects file changes
- Rebuilds the package
- Updates `dist/` folder
- Storybook hot-reloads if running concurrently

---

## Package Management

### Working with Specific Packages

**Using pnpm filter:**

```bash
# General syntax
pnpm --filter <package-name> <command>

# Examples
pnpm --filter @grasdouble/lufa_design-system dev
pnpm --filter @grasdouble/lufa_design-system-tokens build
pnpm --filter @grasdouble/lufa_design-system-storybook lint
```

### Adding Dependencies

#### To a Specific Package

```bash
# Add runtime dependency
pnpm --filter @grasdouble/lufa_design-system add clsx

# Add dev dependency
pnpm --filter @grasdouble/lufa_design-system add -D @types/react

# Add peer dependency (manual edit to package.json)
```

#### Workspace Dependencies

**Always use `workspace:^` protocol:**

```json
// packages/design-system/main/package.json
{
  "dependencies": {
    "@grasdouble/lufa_design-system-tokens": "workspace:^"
  }
}
```

**Why?** Ensures packages use local versions during development, published versions in production.

### Listing Packages

```bash
# List all workspace packages
pnpm list --recursive --depth 0

# List design system packages only
pnpm list --recursive --depth 0 --filter "@grasdouble/lufa_design-system*"
```

### Dependency Updates and Reports

```bash
# Check outdated workspace dependencies locally
pnpm outdated -r

# Update specific dependency
pnpm --filter @grasdouble/lufa_design-system update react@latest
```

**Automated updates:** Dependabot creates dependency update PRs using
`.github/dependabot.yml`. The weekly **Cron:Dependency-Report** workflow publishes
the outdated-dependency report in its job summary and as a downloadable artifact.

---

## Testing

### Component Tests (Playwright CT)

#### Running Tests

```bash
# Run all component tests (projects from playwright-ct.config.ts)
pnpm ds:playwright:ci

# Run tests in interactive UI
pnpm ds:playwright:ui

# Run tests for one spec file (path relative to the Playwright package)
pnpm ds:playwright:ci src/foundation/Box.spec.tsx

# Run Firefox tests (the firefox project runs only with CI or PLAYWRIGHT_FIREFOX=1)
PLAYWRIGHT_FIREFOX=1 pnpm ds:playwright:ci --project=firefox
```

#### Updating Visual Snapshots

**When to update:**

- Intentional design changes
- Token value adjustments
- Component layout modifications

**How to update:**

```bash
# Update all snapshots
pnpm ds:playwright:update-snapshots

# Update all snapshots of one spec file, then compress
pnpm ds:playwright:ci src/foundation/Box.spec.tsx --update-snapshots=all && pnpm ds:playwright:compress-snapshots
```

**⚠️ Important:** Visual snapshots are platform-specific. Use Docker for Linux snapshots:

```bash
# Generate the Linux snapshots in a container
pnpm ds:playwright:docker:update-snapshots-linux
```

Read [the known limit of this script](../playwright/_docs/docker-linux-snapshots.md#registry-access) first. The simplest way is the [`snapshot-update` label](../playwright/_docs/snapshot-update.md) on the pull request.

#### Snapshot Management

**Compression (reduces repo size):**

```bash
# Manual compression
pnpm ds:playwright:compress-snapshots

# Automatic compression (pre-commit hook)
# Runs via lint-staged on `git commit`
```

Both need `oxipng`. Without it, the manual command fails, and the pre-commit hook skips the compression.

### Test Writing Guidelines

**Test Structure (5-part pattern):**

```typescript
// src/foundation/NewComponent.spec.tsx
import { test, expect } from '@playwright/experimental-ct-react';
import { NewComponent } from '@grasdouble/lufa_design-system';
import { expectAccessibleInEveryMode } from '../support/contrast';

test.describe('NewComponent', () => {

  // 1. Basic Rendering
  test('renders with default props', async ({ mount }) => {
    const component = await mount(<NewComponent />);
    await expect(component).toBeVisible();
  });

  // 2. Prop Variants
  test('applies size variant', async ({ mount }) => {
    const component = await mount(<NewComponent size="lg" />);
    await expect(component).toHaveClass(/size-lg/);
  });

  // 3. User Interactions
  test('handles click events', async ({ mount }) => {
    let clicked = false;
    const component = await mount(
      <NewComponent onClick={() => { clicked = true; }} />
    );
    await component.click();
    expect(clicked).toBe(true);
  });

  // 4. Accessibility
  test('passes axe in every mode', async ({ mount, page }) => {
    await mount(<NewComponent />);
    await expectAccessibleInEveryMode(page);
  });

  // 5. Visual Regression: `chromium-dark` runs the tests of this block in dark mode
  test.describe('Visual Regression', () => {
    test('renders all variants', async ({ mount }) => {
      const component = await mount(<NewComponent />);
      await expect(component).toHaveScreenshot('new-component-all-variants.png');
    });
  });
});
```

**Best practices:**

- Test user-facing behavior, not implementation
- Use accessible locators (`getByRole`, `getByLabel`)
- Cover all component variants
- Include keyboard navigation tests
- Keep one screenshot with all the variants of a component, in a `Visual Regression` block

---

## Code Quality

### Linting

```bash
# Lint all design system packages
pnpm ds:all:lint

# Lint specific package
pnpm ds:main:lint

# Lint with auto-fix
pnpm --filter @grasdouble/lufa_design-system lint --fix
```

**Configuration:** Extends `@grasdouble/lufa_config_eslint` (shared config)

**Rules:**

- Typed rules of `typescript-eslint`
- React and React Hooks rules
- In main, components cannot import the token package: they use the CSS variables

### Formatting

```bash
# Format all design system packages
pnpm ds:all:prettier:write

# Format specific package
pnpm --filter @grasdouble/lufa_design-system prettier:write

# Check formatting (CI mode)
pnpm --filter @grasdouble/lufa_design-system prettier:check
```

**Configuration:** Uses `@grasdouble/lufa_config_prettier` (shared config)

**Plugins:**

- `@ianvs/prettier-plugin-sort-imports` - Sorts imports

`sort-package-json` sorts the `package.json` files, in the pre-commit hook.

### Pre-commit Hooks

**Husky + lint-staged:**

Automatically runs on `git commit`:

1. **ESLint and Prettier**, on the staged files
2. **Type checking**, when a TypeScript file changes
3. **Snapshot compression**, when a PNG snapshot changes

**Configuration:** the `lint-staged` field of each `package.json`.

**Bypass (not recommended):**

```bash
git commit --no-verify -m "WIP: skip hooks"
```

### Validation Scripts

```bash
# Validate the tokens (modes, metadata, references between levels)
pnpm ds:tokens:validate:tokens

# Validate the components (props, accessibility contracts, styles, client directives)
pnpm ds:main:validate:components

# Check that every referenced token exists
pnpm ds:all:validate:token-usage

# Validate the AI agent instructions
pnpm validate:docs
```

---

## Git Workflow

### Branch Strategy

| Branch Pattern | Purpose               | Example                         |
| -------------- | --------------------- | ------------------------------- |
| `main`         | Production-ready code | -                               |
| `feat/*`       | New features          | `feat/add-badge-component`      |
| `fix/*`        | Bug fixes             | `fix/button-hover-state`        |
| `docs/*`       | Documentation updates | `docs/update-storybook-guide`   |
| `chore/*`      | Maintenance tasks     | `chore/upgrade-typescript`      |
| `refactor/*`   | Code refactoring      | `refactor/extract-button-logic` |

### Creating a Feature Branch

```bash
# Start from latest main
git checkout main
git pull origin main

# Create feature branch
git checkout -b feat/your-feature-name
```

### Commit Message Format

**Follow [Conventional Commits](https://www.conventionalcommits.org/):**

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**

- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Formatting (no code change)
- `refactor` - Code refactoring
- `perf` - Performance improvement
- `test` - Adding/updating tests
- `chore` - Maintenance tasks
- `build` - Build system changes
- `ci` - CI/CD changes

**Scopes (Design System):**

- `tokens` - Token changes
- `components` - Components
- `storybook` - Storybook stories
- `playwright` - Component tests
- `docusaurus` - Documentation site
- `themes` - Theme variants

**Examples:**

```bash
# Good commit messages
git commit -m "feat(components): add a wrap prop to Stack"
git commit -m "fix(components): resolve Button disabled state hover issue"
git commit -m "docs(storybook): add interactive examples for Box alignment"
git commit -m "test(playwright): add visual regression tests for dark mode"
git commit -m "chore(tokens): update color palette based on design review"

# Bad commit messages (avoid these)
git commit -m "fix stuff"
git commit -m "WIP"
git commit -m "update"
```

### Pull Request Process

1. **Push your branch:**

   ```bash
   git push origin feat/your-feature-name
   ```

2. **Create Pull Request:**
   - Go to GitHub repository
   - Click "Compare & pull request"
   - Fill out PR template:
     - **Title:** Use conventional commit format
     - **Description:** Explain what and why
     - **Screenshots:** For UI changes
     - **Related issues:** Reference issue numbers (`Closes #123`)
     - **Changeset:** Include one for each changed package

3. **Review checklist:**
   - ✅ All CI checks pass (build, lint, test)
   - ✅ Changeset created (if applicable)
   - ✅ Documentation updated
   - ✅ Tests added/updated
   - ✅ Visual regression snapshots reviewed

4. **Address review comments:**

   ```bash
   # Make changes
   git add .
   git commit -m "refactor: address review comments"
   git push origin feat/your-feature-name
   ```

5. **Merge:**
   - After one approval and the required checks, the pull request is squashed and merged
   - Delete feature branch after merge

---

## Release Process

### Using Changesets

**What are Changesets?**

Changesets are Markdown files that describe changes and trigger semantic versioning.

**When to create a Changeset:**

Each package with a changed file needs a changeset, also the private ones (tests, Storybook, documentation). `AGENTS.md` has the full rules: grouping, names and prefixes.

- `minor` for a new feature
- `patch` for a fix, a refactor or documentation
- `major` for a breaking change

A check of the pull request fails when a changeset is missing. It ignores the Markdown files.

### Creating a Changeset

```bash
# Interactive prompt
pnpm changeset
```

**Steps:**

1. **Select affected packages** (use space to select, enter to confirm)

   ```
   ◯ @grasdouble/lufa_design-system-tokens
   ◉ @grasdouble/lufa_design-system
   ◯ @grasdouble/lufa_design-system-themes
   ◉ @grasdouble/lufa_design-system-storybook
   ```

2. **Choose version bump type** for each package: major, minor or patch

3. **Write clear description**, with the type of the change first:

   ```markdown
   ---
   '@grasdouble/lufa_design-system': minor
   '@grasdouble/lufa_design-system-storybook': patch
   ---

   feat: add a `wrap` prop to Stack
   ```

   The file is in `.changeset/`, at the root of the repository. Give it a descriptive name, such as `add-stack-wrap.md`.

4. **Commit changeset:**

   ```bash
   git add .changeset/
   git commit -m "chore: add changeset for Stack wrap prop"
   ```

### Version Bumping (Maintainers Only)

```bash
# Apply changesets → bump package.json versions → update CHANGELOGs
pnpm changeset version
```

**What this does:**

- Reads all changesets in `.changeset/` directory
- Bumps package versions in `package.json`
- Updates `CHANGELOG.md` files
- Deletes consumed changeset files

### Publishing (Automated via CI)

**GitHub Actions workflow** (`.github/workflows/global-release-changeset.yml`):

1. Runs on each push to `main`, or manually
2. Builds all the packages
3. Versions the packages from the changesets, or publishes the new versions to GitHub Packages

**Manual publish (emergency only):**

```bash
# Build all packages
pnpm all:build

# Publish (requires authentication)
pnpm changeset publish
```

---

## Troubleshooting

### Common Issues

[Build Configuration > Troubleshooting](./build-configuration.md#troubleshooting) covers the problems of the build: a package that does not resolve, variables without a value, a component that Storybook or the tests do not see.

#### 1. `pnpm install` fails

**Solution:** Clear the store and the installed packages, then install again. Keep `pnpm-lock.yaml`:

```bash
# Clear pnpm cache
pnpm store prune

# Reinstall
pnpm clean:node_module
pnpm install
```

#### 2. "Visual regression tests fail on different OS"

**Cause:** Pixel differences between macOS/Linux/Windows

**Solution:** Each system has its own snapshots. Update the Linux ones with the [`snapshot-update` label](../playwright/_docs/snapshot-update.md)

#### 3. "Utility classes not generated"

**Cause:** `generate-utilities` script not run, or the config of the component is not in its `COMPONENT_CONFIGS`

**Solution:**

```bash
# Main package build script runs this automatically:
pnpm --filter @grasdouble/lufa_design-system generate:utilities --all

# Or run manually:
cd packages/design-system/main
node scripts/generate-utilities.cjs --all
```

### Debug Commands

```bash
# Check package dependency graph
pnpm list --depth 1

# Check which packages are out of date
pnpm outdated --recursive

# Check workspace protocol resolution
pnpm why @grasdouble/lufa_design-system-tokens

# Compare the versions with .tool-versions
node -v
pnpm -v
```

### Getting Help

**Resources:**

- [Design System README](../README.md)
- [Storybook Stories](http://localhost:6006) (when running)
- [Docusaurus Docs](http://localhost:3000) (when running)
- [GitHub Issues](https://github.com/grasdouble/Lufa-Design-System/issues)

---

## Quick Reference Card

### Daily Development

```bash
# Start development
pnpm ds:all:dev                 # Storybook + watch mode + docs

# Run tests
pnpm ds:playwright:ui           # Interactive test UI

# Code quality
pnpm ds:all:lint                # Check linting
pnpm ds:all:prettier:write      # Format code
```

### Building

```bash
pnpm ds:all:build               # Full build
pnpm ds:tokens:build            # Just tokens
pnpm ds:main:build              # Just main (requires tokens)
```

### Testing

```bash
pnpm ds:playwright:ci           # Run tests
pnpm ds:playwright:ui           # Interactive UI
pnpm ds:playwright:update-snapshots # Update visual snapshots
```

### Git Workflow

```bash
git checkout -b feat/my-feature # Create feature branch
git commit -m "feat(scope): description" # Commit with conventional format
pnpm changeset                  # Create changeset
git push origin feat/my-feature # Push branch
# Create PR on GitHub
```

### Package Management

```bash
pnpm --filter <pkg> <cmd>       # Run command in specific package
pnpm --filter <pkg> add <dep>   # Add dependency to package
pnpm list --recursive --depth 0 # List all workspace packages
```
