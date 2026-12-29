# Design System Development Policies

## Overview

This document defines the development policies of the Lufa Design System for changesets, component tests and design tokens. They apply to human developers and to AI agents.

---

## 1. Changesets

The packages are published, so each change to a package needs a changeset. Follow the [Changesets rules](../../../AGENTS.md#changesets--naming-and-content) of the root `AGENTS.md`.

---

## 2. Component Testing Requirements

### Policy

Every component **MUST** have comprehensive Playwright component tests before being considered complete.

**Required coverage:**

- ✅ All props and their variants
- ✅ Interactive behaviors (clicks, keyboard navigation)
- ✅ Accessibility features (ARIA, roles, focus management)
- ✅ Edge cases and error states
- ✅ Visual regression snapshots

**Test location:** `packages/design-system/playwright/src/`, in the category folder of the component

**Rationale:** Applications use the design system in production, so comprehensive tests are our safety net to ensure that a change doesn't break functionality.

---

## 3. Token-First Architecture

### Policy

Components **MUST** use design tokens for all design values. Direct use of primitives or hard-coded values is **NOT allowed**.

**Required:**

- ✅ Use CSS custom properties in `.module.css` files (`var(--lufa-semantic-*)` or `var(--lufa-component-*)`)
- ✅ Use `STORY_COLORS` in Storybook inline styles (`storybook/src/constants/storyColors.ts`)

**Forbidden:**

- ❌ Importing `@grasdouble/lufa_design-system-tokens` in components (ESLint rejects it)
- ❌ Hard-coded values (`padding: '16px'`, `color: '#FF0000'`)
- ❌ Magic numbers without token references

**Rationale:** Token-based design ensures consistency, enables theming, and makes it easy to update design decisions globally.

See [Token Architecture](../tokens/_docs/ARCHITECTURE.md) for detailed guidance.

---

## Document History

- **2026-12-29**: Removed the policies of the refactoring phase and the BMM workflow section, and added the pointer to the Changesets rules
- **2026-01-25**: Initial version - No public documentation during refactoring phase policy
