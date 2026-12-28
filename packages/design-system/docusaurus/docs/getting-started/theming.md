---
id: theming
title: Theming Guide
sidebar_label: Theming
description: Customize themes and tokens for the design system.
sidebar_position: 3
---

# Theming Guide

Customize the Lufa Design System to match your brand identity using design tokens and modes.

## Understanding the Token Architecture

Lufa uses a **three-layer token architecture** (ADR-011) that separates immutable primitives from themeable semantic tokens:

```
┌──────────────────────────────────────────────────────┐
│         Layer 3: Component Tokens                    │
│    Component-specific styling (themeable)            │
│    Button, badge and other component tokens          │
│    --lufa-component-badge-border-radius              │
└─────────────────────┬────────────────────────────────┘
                      │ references
┌─────────────────────▼────────────────────────────────┐
│         Layer 2: Semantic Tokens                     │
│    Meaningful, mode-aware tokens (themeable)         │
│    --lufa-semantic-ui-background-page                │
│    --lufa-semantic-ui-text-primary                   │
│    Semantic tokens (ui, interactive, layout, etc.)   │
└─────────────────────┬────────────────────────────────┘
                      │ references
┌─────────────────────▼────────────────────────────────┐
│         Layer 1: Primitive Tokens                    │
│    Immutable constants (never change)                │
│    --lufa-primitive-color-blue-600: #2563eb          │
│    --lufa-primitive-spacing-16: 16px                 │
│    Like Math.PI - always the same value              │
└──────────────────────────────────────────────────────┘
```

### Key Architectural Principles

**1. Primitive Tokens = Immutable Constants**

- Raw values that **never change** regardless of mode or theme
- Think of them like `Math.PI` - always the same value
- Examples: `--lufa-primitive-color-blue-600`, `--lufa-primitive-spacing-16`
- Used as building blocks, not directly in components

**2. Semantic Tokens = Mode-Aware Meanings**

- Provide meaningful names for different contexts
- **Change based on mode** (light/dark/high-contrast)
- Examples: `--lufa-semantic-ui-text-primary`, `--lufa-semantic-ui-background-page`
- Reference primitive tokens, but mapping changes per mode

**3. Component Tokens = Component-Specific Styles**

- Specific styling for individual components
- Also **mode-aware** and can be customized
- Examples: `--lufa-component-button-type-solid-variant-primary-background-default`, `--lufa-component-badge-border-radius`
- Reference semantic tokens for consistency

## Using Built-in Modes

Lufa includes three built-in **modes** for accessibility and user preference:

- **`light`** - Standard light mode (default)
- **`dark`** - Dark mode for low-light environments
- **`high-contrast`** - High-contrast mode for accessibility (WCAG AAA)

### Mode Switching Example

```tsx title="src/App.tsx"
import '@grasdouble/lufa_design-system/style.css';

import type { ThemeMode } from '@grasdouble/lufa_design-system';
import { useTheme } from '@grasdouble/lufa_design-system';

function App() {
  const { mode, setMode } = useTheme({ defaultMode: 'auto' });

  return (
    <div>
      <select value={mode} onChange={(event) => setMode(event.target.value as ThemeMode)}>
        <option value="auto">System preference</option>
        <option value="light">Light Mode</option>
        <option value="dark">Dark Mode</option>
        <option value="high-contrast">High-Contrast Mode</option>
      </select>
      {/* Your app content */}
    </div>
  );
}
```

### Automatic System Preference Detection

Select `auto` in `useTheme` to listen to `prefers-color-scheme` and
`prefers-contrast`. The shared controller writes the resolved `light`, `dark`, or
`high-contrast` value to `data-mode`, because the generated token CSS uses
attribute selectors. It also retains `data-theme=""` for the default theme so
the base token cascade remains active.

`useThemeMode` remains available as a deprecated compatibility adapter and
delegates to the same controller, so the two hooks never compete for ownership.

## Customizing Design Tokens

You can customize the design system by overriding **semantic** and **component** tokens. **Never override primitive tokens directly** - they are immutable constants.

### Override Semantic Tokens

Put structural tokens (radius, shadow, motion, font) in the bare `[data-theme]` block: they apply in every mode. Put colours in one block per mode, light included. In the bare block, a colour would either have no effect, because the base sets it per mode, or show in every mode, high contrast included.

```css title="src/custom-theme.css"
/* Load after the Lufa stylesheet. */
[data-theme] {
  /* Structural tokens apply in every mode */
  --lufa-semantic-ui-border-radius-small: 0.75rem;
}

[data-theme][data-mode='light'] {
  /* ✅ CORRECT: Override colours for light mode. Applies when data-mode is set (useTheme always sets it) */
  --lufa-semantic-ui-background-page: #f0f9ff;
  --lufa-semantic-ui-text-primary: #0c4a6e;
  --lufa-component-button-type-solid-variant-primary-background-default: #0284c7;
}

[data-theme][data-mode='dark'] {
  /* ✅ CORRECT: Override semantic tokens for dark mode */
  --lufa-semantic-ui-background-page: #0c4a6e;
  --lufa-semantic-ui-text-primary: #f0f9ff;
  --lufa-component-button-type-solid-variant-primary-background-default: #0ea5e9;
}

/* ❌ WRONG: Don't override primitives - they are constants */
/* --lufa-primitive-color-blue-600: #custom; */
```

Import your custom theme after the design system CSS:

```tsx title="src/main.tsx"
import '@grasdouble/lufa_design-system/style.css';
import './custom-theme.css'; // Your overrides
```

### Understanding Token Layers

**Primitive Tokens (Immutable)**

```css
/* These NEVER change - like Math.PI */
--lufa-primitive-color-blue-600: #2563eb; /* Always this hex value */
--lufa-primitive-spacing-16: 16px; /* Always 16 pixels */
--lufa-primitive-color-gray-900: #111827; /* Always this shade */
```

**Semantic Tokens (Mode-Aware)**

```css
/* Light mode */
[data-theme][data-mode='light'] {
  --lufa-semantic-ui-text-primary: var(--lufa-primitive-color-gray-900);
  --lufa-semantic-ui-background-page: var(--lufa-primitive-color-gray-50);
}

/* Dark mode - same token name, different primitive mapping */
[data-theme][data-mode='dark'] {
  --lufa-semantic-ui-text-primary: var(--lufa-primitive-color-gray-50);
  --lufa-semantic-ui-background-page: var(--lufa-primitive-color-gray-900);
}
```

**Component Tokens (Component-Specific)**

```css
/* Component tokens (examples) */
--lufa-component-button-type-solid-variant-primary-background-default
--lufa-component-badge-border-radius
```

## Available Token Categories

### Semantic UI Tokens

```css
/* Page and Surface Backgrounds */
--lufa-semantic-ui-background-page          /* Main page background */
--lufa-semantic-ui-background-surface-default /* Card/panel backgrounds */

/* Text Colors */
--lufa-semantic-ui-text-primary             /* Primary text */
--lufa-semantic-ui-text-secondary           /* Secondary text */
--lufa-semantic-ui-text-tertiary            /* Tertiary/subtle text */

/* Status Colors */
--lufa-semantic-ui-text-success             /* Success messages */
--lufa-semantic-ui-text-error               /* Error messages */
--lufa-semantic-ui-text-warning             /* Warning messages */
--lufa-semantic-ui-text-info                /* Info messages */

/* Borders */
--lufa-semantic-ui-border-default           /* Default borders */
--lufa-semantic-ui-border-strong            /* Emphasized borders */

/* Status Borders */
--lufa-semantic-ui-border-success           /* Success borders */
--lufa-semantic-ui-border-error             /* Error borders */
--lufa-semantic-ui-border-warning           /* Warning borders */
--lufa-semantic-ui-border-info              /* Info borders */
```

### Component Button Tokens

```css
/* Primary Button */
--lufa-component-button-type-solid-variant-primary-background-default
--lufa-component-button-type-solid-variant-primary-background-hover
--lufa-component-button-type-solid-variant-primary-background-active
--lufa-component-button-type-solid-variant-primary-text

/* Secondary Button */
--lufa-component-button-type-solid-variant-secondary-background-default
--lufa-component-button-type-solid-variant-secondary-background-hover
--lufa-component-button-type-solid-variant-secondary-text

/* Destructive Button */
--lufa-component-button-type-solid-variant-destructive-background-default
--lufa-component-button-type-solid-variant-destructive-background-hover
--lufa-component-button-type-solid-variant-destructive-text
```

### Semantic Spacing & Layout

```css
--lufa-semantic-ui-spacing-tight            /* 4px - minimal spacing */
--lufa-semantic-ui-spacing-compact          /* 8px - compact layouts */
--lufa-semantic-ui-spacing-default          /* 16px - standard spacing */
--lufa-semantic-ui-spacing-comfortable      /* 24px - comfortable spacing */
--lufa-semantic-ui-spacing-spacious         /* 32px - generous spacing */
```

### Semantic Border Radius

```css
--lufa-semantic-ui-border-radius-small             /* 4px - subtle rounding */
--lufa-semantic-ui-border-radius-default           /* 8px - standard (most common) */
--lufa-semantic-ui-border-radius-medium            /* 12px - emphasized rounding */
--lufa-semantic-ui-border-radius-large             /* 16px - prominent rounding */
--lufa-semantic-ui-border-radius-full              /* 9999px - pill shape */
```

### Semantic Shadows

```css
--lufa-semantic-ui-shadow-small             /* Subtle elevation */
--lufa-semantic-ui-shadow-medium            /* Standard elevation */
--lufa-semantic-ui-shadow-large             /* Strong elevation */
--lufa-semantic-ui-shadow-extra-large       /* Maximum elevation */
```

### Primitive Tokens (Reference Only)

Primitives are available for **reference**, but should not be used directly in your app code. Use semantic tokens instead.

```css
/* Color Primitives */
--lufa-primitive-color-blue-600: #2563eb;
--lufa-primitive-color-gray-900: #111827;
--lufa-primitive-color-green-500: #22c55e;

/* Spacing Primitives */
--lufa-primitive-spacing-4: 4px;
--lufa-primitive-spacing-16: 16px;
--lufa-primitive-spacing-32: 32px;
```

:::tip Best Practice
Always use **semantic tokens** (e.g., `--lufa-semantic-ui-text-primary`) instead of primitives (e.g., `--lufa-primitive-color-gray-900`). Semantic tokens adapt to modes automatically.
:::

## Creating a Custom Theme

Create a complete theme by overriding semantic and component tokens:

```css title="src/themes/brand-theme.css"
[data-theme][data-mode='light'] {
  /* Brand Colors - Light Mode */
  --lufa-component-button-type-solid-variant-primary-background-default: #6366f1;
  --lufa-component-button-type-solid-variant-primary-background-hover: #4f46e5;
  --lufa-component-button-type-solid-variant-primary-text: #ffffff;

  /* Surface Colors - Light Mode */
  --lufa-semantic-ui-background-page: #ffffff;
  --lufa-semantic-ui-background-surface-default: #f9fafb;

  /* Text Colors - Light Mode */
  --lufa-semantic-ui-text-primary: #111827;
  --lufa-semantic-ui-text-secondary: #6b7280;
  --lufa-semantic-ui-text-tertiary: #6b7280;

  /* Border Colors - Light Mode */
  --lufa-semantic-ui-border-default: #e5e7eb;
}

[data-theme] {
  /* Spacing & Layout (structural: apply in every mode) */
  --lufa-semantic-ui-spacing-default: 16px;
  --lufa-semantic-ui-spacing-comfortable: 24px;

  /* Border Radius (structural: apply in every mode) */
  --lufa-semantic-ui-border-radius-default: 12px;
  --lufa-semantic-ui-border-radius-large: 16px;
}

[data-theme][data-mode='dark'] {
  /* Brand Colors - Dark Mode */
  --lufa-component-button-type-solid-variant-primary-background-default: #818cf8;
  --lufa-component-button-type-solid-variant-primary-background-hover: #a5b4fc;

  /* Surface Colors - Dark Mode */
  --lufa-semantic-ui-background-page: #111827;
  --lufa-semantic-ui-background-surface-default: #1f2937;

  /* Text Colors - Dark Mode */
  --lufa-semantic-ui-text-primary: #f9fafb;
  --lufa-semantic-ui-text-secondary: #d1d5db;

  /* Border Colors - Dark Mode */
  --lufa-semantic-ui-border-default: #374151;
}

[data-theme][data-mode='high-contrast'] {
  /* High-Contrast Mode Overrides */
  --lufa-semantic-ui-text-primary: #ffffff; /* 21:1 on black */
  --lufa-semantic-ui-background-page: #000000;
  --lufa-semantic-ui-border-default: #ffffff;
  --lufa-component-button-type-solid-variant-primary-background-default: #93c5fd; /* blue-300, 11.65:1 on black */
  --lufa-component-button-type-solid-variant-primary-text: #000000; /* 11.65:1 on blue-300 */
}
```

Control borders (inputs, outline buttons, dot navigation) read `--lufa-core-color-neutral-border-control-default` and `-hover`, not `--lufa-semantic-ui-border-default`. If your theme changes neutral borders, override those two core tokens too.

Import your custom theme:

```tsx title="src/main.tsx"
import '@grasdouble/lufa_design-system/style.css';
import './themes/brand-theme.css'; // Your custom theme
```

## Using Tokens in JavaScript

The package root exports the token values as JSON, keyed by layer (`primitive`, `core`, `semantic`, `component`):

```tsx
import tokens from '@grasdouble/lufa_design-system-tokens';

// Static, resolved value (light). Does not change with theme or mode.
const pageBackground = tokens.semantic.ui.background.page; // "#f9fafb"
```

These are resolved static values. CSS variables follow the active theme and mode, so use `var(--lufa-…)` in styles that must adapt:

```tsx
const styles = { backgroundColor: 'var(--lufa-semantic-ui-background-page)' };
```

:::warning Don't Use Primitives Directly
Avoid using primitive tokens directly in component code:

```tsx
// ❌ WRONG - primitive tokens don't adapt to modes
backgroundColor: 'var(--lufa-primitive-color-gray-100)';

// ✅ CORRECT - semantic tokens adapt automatically
backgroundColor: 'var(--lufa-semantic-ui-background-surface-default)';
```

:::

## Mode Validation

Use the Lufa CLI to validate your custom themes:

```bash
# Install the CLI (if not already installed)
pnpm add -D @grasdouble/lufa_design-system-cli

# Validate your theme
pnpm dlx @grasdouble/lufa_design-system-cli theme-validate ./src/themes/brand-theme.css
```

The validator checks:

- All required semantic tokens are defined
- CSS syntax is valid
- Color contrast meets WCAG 2.1 AA standards (WCAG AAA for high-contrast)
- Token values are properly formatted
- Mode selectors are correctly structured

## Best Practices

### Do ✅

- **Use semantic tokens** for all component styling (they adapt to modes automatically)
- **Test all three modes** (light, dark, high-contrast) for accessibility
- **Maintain WCAG 2.1 AA contrast ratios** (4.5:1 for text, 3:1 for UI)
- **Use WCAG AAA standards** for high-contrast mode (7:1 for text)
- **Document custom tokens** in your project's style guide
- **Use the CLI validator** before deploying theme changes
- **Understand token layers** - primitives are constants, semantics provide meaning
- **Override semantic tokens** to customize, never primitives

### Don't ❌

- **Don't override primitive tokens** - they are immutable constants (like `Math.PI`)
- **Don't hardcode colors** in component styles - use semantic tokens
- **Don't skip high-contrast mode** if your app needs to be accessible
- **Don't omit `data-theme`** - generated token rules match `[data-theme]`; set `data-mode` alongside it only without `useTheme` (with `useTheme`, the hook writes it)
- **Don't forget to test accessibility** after customization
- **Don't reference primitives directly** in app code - use semantic tokens

## Token Architecture Deep Dive

### The Math.PI Analogy

Think of primitive tokens like mathematical constants:

```javascript
// Math.PI is always 3.14159... regardless of context
Math.PI === 3.14159...  // Always true

// Similarly, primitives are always the same value
--lufa-primitive-color-blue-600: #2563eb;  // Always this hex
```

You wouldn't try to change `Math.PI`, and you shouldn't change primitive tokens. Instead, use them as building blocks:

```css
/* ✅ Semantic tokens map primitives to meanings */
[data-theme][data-mode='light'] {
  --lufa-semantic-ui-text-primary: var(--lufa-primitive-color-gray-900);
}

[data-theme][data-mode='dark'] {
  /* Same semantic name, different primitive mapping */
  --lufa-semantic-ui-text-primary: var(--lufa-primitive-color-gray-50);
}
```

### Modes and Themes

Modes and themes are orthogonal:

- **Modes** (`data-mode`) - Light, dark, and high contrast
- **Themes** (`data-theme`) - Default, Ocean, Forest, and additional brand variants

You can combine any supported mode with any theme:

- Ocean theme + Dark mode
- Forest theme + High-contrast mode
- Default theme + Light mode

## Next Steps

- [Explore Color Tokens](/docs/tokens/colors) - Complete color system reference
- [Typography Tokens](/docs/tokens/typography) - Font and text styling
- [Spacing Tokens](/docs/tokens/spacing) - Layout and spacing system
- [Component Customization](/docs/components/overview) - Component-specific styling

:::tip Need Help?
Join our community on [GitHub Discussions](https://github.com/grasdouble/Lufa-Design-System/discussions) for theming questions and examples.
:::
