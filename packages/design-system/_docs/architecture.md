# Lufa Design System - Architecture Documentation

**Version:** 0.11.0  
**Status:** Production Ready ✅  
**Last Updated:** 2026-01-26  
**Purpose:** Single source of truth for all architectural decisions and rules

---

## Executive Summary

The Lufa Design System is a **token-based React component library** implementing a **4-level semantic token architecture** (745 tokens) with comprehensive WCAG 2.1 AA compliance, runtime theme switching, and 11 themes (default plus 10 bundled). The system follows strict architectural principles documented in 14 Architecture Decision Records (ADRs), with the foundational principle being **Immutable Foundations** - where Level 1 tokens are constants that never change with themes or modes.

### Key Metrics

| Metric               | Value                        | Status      |
| -------------------- | ---------------------------- | ----------- |
| **Design Tokens**    | 745 (4 levels)               | ✅ Complete |
| **React Components** | 49 exported (40 top-level)   | ✅ Complete |
| **Themes**           | 11 (default plus 10 bundled) | ✅ Complete |
| **Test Coverage**    | 2506 Playwright tests listed | ✅ Complete |
| **Accessibility**    | WCAG 2.1 AA target           | ✅ Complete |
| **Bundle Size**      | 45.78 KB (minified, gzipped) | ✅ < 50KB   |
| **ADRs Implemented** | 14/14                        | ✅ Complete |

---

## Table of Contents

1. [Foundational Principles](#1-foundational-principles)
2. [Token Architecture](#2-token-architecture)
3. [Theming System](#3-theming-system)
4. [Interaction Architecture](#4-component-architecture)
5. [Architecture Decision Records (ADRs)](#5-architecture-decision-records-adrs)
6. [Build System](#6-build-system)
7. [Testing Strategy](#7-testing-strategy)
8. [Accessibility Architecture](#8-accessibility-architecture)
9. [Performance Architecture](#9-performance-architecture)
10. [Validation & Quality Gates](#10-validation--quality-gates)

---

## 1. Foundational Principles

These 5 principles are **mandatory** for all design system work. Violations should be flagged in code review.

### 1.1 Immutable Foundations Principle ⭐ CRITICAL

> **[ADR-011](./adrs/ADR-011-IMPLEMENTED-token-architecture-primitives-immutable.md)**: Token Architecture - Foundations as Immutable Constants

**Principle:** Foundation tokens (Level 1) are **immutable constants** that never change with themes or modes. All theming and mode switching happens at semantic and component token levels.

**Rationale:**

- **Semantic Clarity:** Foundations = "paint catalog" (all available colors), Semantic = "paint choices" (which colors to use where)
- **Predictable Behavior:** `primitive.color.blue.600` always = `#2563eb`, regardless of theme or mode
- **Flexible Theming:** Themes override semantic tokens, not primitives. Multiple themes can reference same primitives differently.

**Rules:**

- ❌ Foundations MUST NOT have `modes` metadata
- ❌ Foundations MUST NOT have `themeable: true` flag
- ❌ Foundations MUST NOT reference other primitives (only raw values)
- ✅ Foundations use raw values only: `#3b82f6`, `16px`, `600`, etc.
- ✅ Interactions MUST NEVER reference primitive tokens directly

**Example:**

```json
// ❌ WRONG - Foundation with modes
{
  "primitive": {
    "color": {
      "blue": {
        "600": {
          "$value": "#2563eb",
          "$extensions": {
            "lufa": {
              "modes": { "dark": "#3b82f6" } // ❌ FORBIDDEN!
            }
          }
        }
      }
    }
  }
}

// ✅ CORRECT - Semantic with modes
{
  "semantic": {
    "ui": {
      "action": {
        "primary": {
          "$value": "{primitive.color.blue.600}",
          "$extensions": {
            "lufa": {
              "modes": {
                "light": "{primitive.color.blue.600}",
                "dark": "{primitive.color.blue.500}" // ✅ Different primitive
              }
            }
          }
        }
      }
    }
  }
}
```

**Validation:** CLI tool enforces this (see section 10).

---

### 1.2 Separation of Modes and Themes ⭐ CRITICAL

> **[ADR-001](./adrs/ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)**: Modes vs Themes Separation  
> **[ADR-002](./adrs/ADR-002-IMPLEMENTED-html-attributes-naming.md)**: HTML Attributes Naming Convention

**Principle:** Modes (accessibility) and Themes (branding) are **orthogonal architectural concepts** managed separately.

**Definitions:**

| Concept    | Purpose        | Values                               | Applied via  | Package        |
| ---------- | -------------- | ------------------------------------ | ------------ | -------------- |
| **Modes**  | Accessibility  | `light` \| `dark` \| `high-contrast` | `data-mode`  | `@lufa/tokens` |
| **Themes** | Brand variants | `default` \| `ocean` \| `forest` ... | `data-theme` | `@lufa/themes` |

**Orthogonal Relationship:**

- Modes and themes combine independently: 3 modes × 11 themes (default plus 10 bundled) = **33 configurations**
- Example: Ocean theme + Dark mode ✅
- Example: Forest theme + High-contrast mode ✅

**Implementation:**

```html
<!-- Separate attributes for separate concerns -->
<html data-mode="dark" data-theme="ocean">
  <!-- Interactions render with dark mode + ocean theme -->
</html>
```

```css
/* Mode switching (tokens package) */
[data-theme][data-mode='dark'] {
  --lufa-core-color-neutral-background: var(--lufa-primitive-color-gray-900);
}

/* Theme switching (themes package) */
[data-theme='ocean'] {
  --lufa-core-color-brand-primary: var(--lufa-primitive-color-cyan-600);
}
```

**Benefits:**

- ✅ Standards alignment (W3C, WCAG terminology)
- ✅ Clear package boundaries
- ✅ Independent versioning
- ✅ Accessibility separate from aesthetics

---

### 1.3 Token-First Design

**Principle:** Interactions MUST NEVER use hard-coded design values. All styling references semantic or component tokens.

**Rules:**

- ❌ NO hard-coded colors, spacing, font sizes in component code
- ❌ NO magic numbers or strings
- ✅ ALL design values come from tokens
- ✅ Use `var(--lufa-semantic-*)` or `var(--lufa-component-*)` CSS variables

**Example:**

```tsx
// ❌ BAD - Hard-coded values
const Button = () => (
  <button style={{ padding: '16px', color: '#FF0000' }}>Click</button>
);

// ✅ GOOD - Token-based CSS Modules
// Button.module.css
.button {
  padding: var(--lufa-component-button-padding-md);
  color: var(--lufa-semantic-ui-text-on-primary);
  background: var(--lufa-semantic-ui-action-primary);
}
```

**Enforcement:**

- Code review checklist
- Future: ESLint rule to detect hard-coded values

---

### 1.4 Composition Over Inheritance

**Principle:** Build complex components by composing simple primitives.

**Rules:**

- ✅ Reuse existing primitives (Box, Stack, Text, Icon)
- ✅ Interactions expose composition-friendly props
- ❌ Avoid deep component hierarchies
- ❌ Avoid component inheritance/extension patterns

**Example:**

```tsx
// Button composes Box + Icon + Text
<Button variant="primary" icon={<Check />}>
  Save Changes
</Button>;

// Internally:
function Button({ variant, icon, children, ...props }) {
  return (
    <Box as="button" padding="md" className={variantClasses[variant]} {...props}>
      {icon && <Icon size="md">{icon}</Icon>}
      <Text weight="semibold">{children}</Text>
    </Box>
  );
}
```

**Benefits:**

- Reusability without duplication
- Easier testing (test primitives independently)
- Flexible composition

---

### 1.5 Accessibility by Default

**Principle:** Interactions ship with WCAG 2.1 AA compliance out-of-the-box.

**Requirements:**

- ✅ Semantic HTML (`<button>` not `<div onClick>`)
- ✅ ARIA attributes where needed
- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Focus management (visible focus indicators ≥3:1 contrast)
- ✅ Screen reader support
- ✅ Color contrast (≥4.5:1 text, ≥3:1 UI elements)

**Pattern "on-X" for AAA Contrast** ([ADR-003](./adrs/ADR-003-IMPLEMENTED-high-contrast-token-strategy.md)):

- Label colour on primary fills is `semantic.interactive.action-primary-on` (high-contrast: `hc-black` on `blue-300`, 11.65:1)
- Label colours on fills meet **4.5:1+**; text on the high-contrast page meets **7:1+** (WCAG AAA)

**Testing:**

- Playwright accessibility tests (every component)
- CLI validation (WCAG contrast checks per mode)
- Keyboard navigation tests

---

## 2. Token Architecture

### 2.1 Four-Level Token Hierarchy

**[ADR-011](./adrs/ADR-011-IMPLEMENTED-token-architecture-primitives-immutable.md)**: Token Architecture - Foundations as Immutable Constants

The token system implements a **strict 4-level hierarchy**:

```
Level 4: Interaction Tokens (275 tokens)
   ↓ References via {semantic.*}
Level 3: Semantic Tokens (175 tokens)
   ↓ References via {core.*}
Level 2: Core Tokens (111 tokens)
   ↓ References via {primitive.*}
Level 1: Foundation Tokens (184 tokens)
   = Raw values (16px, #3B82F6, etc.)
```

**Total:** 745 tokens

**Rules:**

- Each level can ONLY reference tokens from the level below
- Interactions can ONLY use Level 3 (Semantic) or Level 4 (Interaction) tokens
- No cross-level jumping (e.g., semantic → primitive directly)

---

### 2.2 Level 1: Foundation Tokens (184 tokens)

**Purpose:** Immutable constants representing raw design values.

**Characteristics:**

- ❌ No `modes` metadata
- ❌ No `themeable` flag
- ✅ Raw values only (`#3b82f6`, `16px`, `600`, etc.)
- ✅ Non-semantic naming (`blue.600`, not `primary`)

**Categories:**

| Category       | Tokens | Examples                                       |
| -------------- | ------ | ---------------------------------------------- |
| **Colors**     | 60     | `blue.50` → `blue.900`, `gray.50` → `gray.950` |
| **Spacing**    | 12     | `0`, `1` (4px), `2` (8px), ..., `12` (48px)    |
| **Typography** | 18     | Font sizes (`xs` → `5xl`), weights (400-700)   |
| **Shadows**    | 6      | `xs`, `sm`, `md`, `lg`, `xl`, `2xl`            |
| **Radius**     | 7      | `none`, `xs`, `sm`, `md`, `lg`, `xl`, `full`   |
| **Motion**     | 8      | Durations, easings                             |

**Example:**

```json
{
  "primitive": {
    "color": {
      "blue": {
        "600": {
          "$value": "#2563eb",
          "$type": "color",
          "$description": "Blue 600 - Medium blue",
          "$extensions": {
            "lufa": {
              "level": "primitive",
              "category": "color"
            }
          }
        }
      }
    }
  }
}
```

---

### 2.3 Level 2: Core Tokens (111 tokens)

**Purpose:** Foundation semantic tokens referencing primitives.

**Characteristics:**

- ✅ References primitives via `{primitive.*}`
- ✅ `modes` metadata for light/dark/high-contrast
- ✅ Purpose-driven naming (`brand.primary`, `neutral.background`)

**Categories:**

| Category                | Tokens | Description                          |
| ----------------------- | ------ | ------------------------------------ |
| **Brand Colors**        | 6      | Primary, secondary + hover/active    |
| **Neutral Colors**      | 9      | Backgrounds, surfaces, borders, text |
| **Semantic Colors**     | 16     | Success, error, warning, info        |
| **Layout Spacing**      | 8      | Page padding, section gaps           |
| **Interaction Spacing** | 10     | Button, input, card spacing          |
| **Typography**          | 9      | Font families, weights, sizes        |

**Multi-Mode Support:**

- Some tokens have mode-specific values
- Modes: `light`, `dark`, `high-contrast`

**Example:**

```json
{
  "core": {
    "brand": {
      "primary": {
        "$value": "{primitive.color.blue.600}",
        "$type": "color",
        "$extensions": {
          "lufa": {
            "level": "core",
            "modes": {
              "light": "{primitive.color.blue.600}",
              "dark": "{primitive.color.blue.500}",
              "high-contrast": "{primitive.color.hc.blue}"
            }
          }
        }
      }
    }
  }
}
```

---

### 2.4 Level 3: Semantic Tokens (175 tokens)

**Purpose:** UI-context tokens for component styling.

**Characteristics:**

- ✅ References core tokens via `{core.*}`
- ✅ UI-specific naming (`ui.action.primary`, `ui.background.page`)
- ✅ Direct usage in components

**Categories:**

| Category                 | Tokens | Description                          |
| ------------------------ | ------ | ------------------------------------ |
| **Interactive States**   | 14     | Default, hover, active, focus        |
| **UI Context Colors**    | 21     | Backgrounds, text, borders           |
| **Interaction Variants** | 24     | Button variants (primary, secondary) |
| **Typography Scale**     | 12     | Heading styles (h1-h6), body         |
| **Z-Index Scale**        | 8      | Layering system                      |
| **UI Spacing**           | 5      | Tight, compact, default, spacious    |

**Example:**

```json
{
  "semantic": {
    "ui": {
      "action": {
        "primary": {
          "$value": "{core.color.brand.primary}",
          "$type": "color",
          "$extensions": {
            "lufa": {
              "level": "semantic",
              "useCase": "Primary CTAs, submit buttons"
            }
          }
        }
      }
    }
  }
}
```

---

### 2.5 Level 4: Interaction Tokens (275 tokens)

**Purpose:** Interaction-specific token overrides.

**Characteristics:**

- ✅ References semantic tokens via `{semantic.*}`
- ✅ Interaction-scoped (`component.button.*`)
- ✅ Activated only when component needs customization

**Interactions:**

| Interaction | Tokens | Purpose                       |
| ----------- | ------ | ----------------------------- |
| **Shared**  | 12     | Cross-component (focus rings) |
| **Button**  | 29     | Button spacing, colors        |
| **Badge**   | 20     | Badge variants                |
| **Input**   | 29     | Input states                  |
| **Card**    | 19     | Card layout (future)          |
| **Modal**   | 28     | Modal overlay (future)        |
| **Tooltip** | 29     | Tooltip sizing (future)       |

**Example:**

```json
{
  "component": {
    "button": {
      "background": {
        "primary": {
          "$value": "{semantic.ui.action.primary}",
          "$type": "color",
          "$extensions": {
            "lufa": {
              "level": "component",
              "component": "button"
            }
          }
        }
      }
    }
  }
}
```

---

### 2.6 Token Naming Convention

**Format:** `--lufa-<level>-<category>-<name>-<variant>`

**Examples:**

```css
/* Level 1: Foundations */
--lufa-primitive-color-blue-600: #2563eb;
--lufa-primitive-spacing-4: 16px;

/* Level 2: Core */
--lufa-core-color-brand-primary: var(--lufa-primitive-color-blue-600);

/* Level 3: Semantic */
--lufa-semantic-ui-action-primary: var(--lufa-core-color-brand-primary);

/* Level 4: Interaction */
--lufa-component-button-background-primary: var(--lufa-semantic-ui-action-primary);
```

---

## 3. Theming System

### 3.1 Architecture Overview

**[ADR-001](./adrs/ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)**: Separation of Modes and Themes

```
                 ┌───────────────────────────────────┐
                 │       Theming System              │
                 └───────────────┬───────────────────┘
                                 │
                 ┌───────────────┴───────────────────┐
                 │                                   │
        ┌────────▼────────┐                ┌────────▼────────┐
        │  Modes System   │                │  Themes System  │
        │  (Accessibility)│                │  (Branding)     │
        └─────────────────┘                └─────────────────┘
        │                                   │
        │ • light                           │ • default
        │ • dark                            │ • ocean
        │ • high-contrast                   │ • forest
        │                                   │ • matrix
        │ Applied: data-mode                │ • cyberpunk
        │ Package: @lufa/tokens             │ • sunset
        │                                   │ • nordic
        │                                   │ • volcano
        │                                   │ • coffee
        │                                   │ • volt
        │                                   │
        │                                   │ Applied: data-theme
        │                                   │ Package: @lufa/themes
        └───────────────────────────────────┴─────────────────
```

---

### 3.2 Modes System (Accessibility)

**Package:** `@grasdouble/lufa_design-system-tokens`  
**Purpose:** Accessibility preferences (WCAG compliance)  
**Implementation:** Token-level mode overrides in Style Dictionary

**Modes:**

1. **Light Mode (Default)**
   - Standard light color scheme
   - System preference: `prefers-color-scheme: light`

2. **Dark Mode**
   - Inverted colors for low-light environments
   - System preference: `prefers-color-scheme: dark`
   - Tokens with dark-specific values

3. **High-Contrast Mode** ([ADR-003](./adrs/ADR-003-IMPLEMENTED-high-contrast-token-strategy.md))
   - Maximum contrast for visual impairments
   - WCAG AAA compliance (7:1+ ratios)
   - System preference: `prefers-contrast: more`
   - Tokens with high-contrast values

**Implementation:**

```css
/* Generated CSS */
:root,
[data-theme][data-mode='light'] {
  --lufa-core-color-neutral-background: var(--lufa-primitive-color-gray-50);
}

[data-theme][data-mode='dark'] {
  --lufa-core-color-neutral-background: var(--lufa-primitive-color-gray-900);
}

[data-theme][data-mode='high-contrast'] {
  --lufa-core-color-neutral-background: var(--lufa-primitive-color-hc-black);
}
```

---

### 3.3 Themes System (Branding)

**Package:** `@grasdouble/lufa_design-system-themes`  
**Purpose:** Brand customization, visual identity  
**Implementation:** CSS variable overrides

**Available Themes (11 total, default plus 10 bundled):**

1. **Default** - Blue (#2563eb) and purple (#9333ea)
2. **Ocean** 🌊 - Cyan (#0891b2) and teal (#0d9488)
3. **Forest** 🌲 - Emerald (#059669) and green (#16a34a)
4. **Matrix** 🖥️ - Neon green (#10b981) and dark green (#047857)
5. **Cyberpunk** 🌃 - Hot pink (#ec4899) and purple (#a855f7)
6. **Sunset** 🌅 - Orange (#f97316) and amber (#f59e0b)
7. **Nordic** ❄️ - Ice blue (#06b6d4) and slate (#64748b)
8. **Volcano** 🌋 - Red (#ef4444) and orange (#f97316)
9. **Coffee** ☕ - Brown (#92400e) and amber (#d97706)
10. **Volt** ⚡ - Lime (#84cc16) and yellow (#eab308)
11. **Steampunk** ⚙️ - Brown (#8b4513) and green (#1f5a37)

**Implementation:**

```css
/* themes/ocean.css */
/* Structural tokens have no mode: one bare block applies in every mode */
[data-theme='ocean'] {
  --lufa-semantic-ui-border-radius-small: var(--lufa-primitive-radius-scale-lg);
}

/* Colours differ by mode: one block for light, one for dark, one for high contrast */
[data-theme='ocean'],
[data-theme='ocean'][data-mode='light'] {
  --lufa-core-color-brand-primary-default: #0e7490;
  --lufa-core-color-brand-primary-hover: #0c2236;
}

[data-theme='ocean'][data-mode='dark'] {
  --lufa-core-color-brand-primary-default: #22d3ee;
  --lufa-core-color-brand-primary-hover: #67e8f9;
}

[data-theme='ocean'][data-mode='high-contrast'] {
  --lufa-core-color-brand-primary-default: #00ffff;
  --lufa-core-color-brand-primary-hover: #33ffff;
}
```

**Efficient Cascade:**

- Override 6 core brand tokens
- Semantic and component tokens update automatically
- Mode-specific values preserved

---

### 3.4 Theme Combination Matrix

**Total Configurations:** 3 modes × 11 themes = **33 configurations**

| Mode / Theme      | Default | Ocean | Forest | Matrix | ... | Volt |
| ----------------- | ------- | ----- | ------ | ------ | --- | ---- |
| **Light**         | ✅      | ✅    | ✅     | ✅     | ... | ✅   |
| **Dark**          | ✅      | ✅    | ✅     | ✅     | ... | ✅   |
| **High-Contrast** | ✅      | ✅    | ✅     | ✅     | ... | ✅   |

**Usage:**

```html
<!-- Light mode + Ocean theme -->
<html data-mode="light" data-theme="ocean">
  <body>
    ...
  </body>
</html>

<!-- Dark mode + Forest theme -->
<html data-mode="dark" data-theme="forest">
  <body>
    ...
  </body>
</html>
```

---

### 3.5 Custom Theme Creation

**Tool:** `@grasdouble/lufa_design-system-cli`

**Workflow:**

1. **Generate Template:**

   ```bash
   lufa-ds-cli theme-template --output-name my-theme
   ```

2. **Customize Tokens:**

   ```css
   [data-theme='my-brand'][data-mode='light'] {
     --lufa-core-color-brand-primary-default: #ff6b6b;
     --lufa-core-color-brand-primary-hover: #ff5252;
     /* ...customize tokens; repeat the colour block for [data-mode='dark'] and [data-mode='high-contrast'] */
   }
   ```

3. **Validate Theme:**

   ```bash
   lufa-ds-cli theme-validate my-theme.css
   # ✓ All required tokens defined
   # ✗ 3 contrast violations found
   ```

4. **Fix Violations:**
   ```bash
   lufa-ds-cli theme-validate my-theme.css --a11y
   # ✗ Button primary: 3.2:1 (requires 4.5:1)
   #   Recommendation: Darken #ff6b6b to #d93636
   ```

**CLI Validation Features:**

- **Completeness:** every themeable token at the chosen level (`starter` by default, or `extended` or `advanced`) must be declared in the light, dark and high-contrast modes
- **WCAG Contrast:** color pair checks (AA compliance)
- **Format:** Hex colors, dimensions validated
- **CSS var() Resolution:** Follows reference chains

---

## 4. Interaction Architecture

### 4.1 Exported Components

**Count:** 49 exported components from the `index.ts` of each folder in `main/src`, 40 of them top-level.

| Folder      | Components                                                                                                    | Count |
| ----------- | ------------------------------------------------------------------------------------------------------------- | ----- |
| foundation  | Box, Stack, Cluster, Flex, Grid, Container, Center, Bleed, Divider, AspectRatio                               | 10    |
| content     | Text, Icon, Badge, Link, Table, TableSortHeader                                                               | 6     |
| feedback    | Alert, Spinner, Toaster                                                                                       | 3     |
| interaction | Button, IconButton, Input, FormField, Textarea, Select, Checkbox, RadioGroup, Radio, Switch, Label, Accordion | 12    |
| overlay     | Modal, Tooltip, Popover, DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator             | 7     |
| composition | Card                                                                                                          | 1     |
| navigation  | Breadcrumb, BreadcrumbItem, DotNav, Pagination, Tabs, Tab, TabList, TabPanel                                  | 8     |
| utility     | Portal, VisuallyHidden                                                                                        | 2     |

---

### 4.2 Component Categorization Criteria

**Purpose:** Clear guidelines for categorizing components into Foundation, Content, Interaction, Composition, or Utility layers.

#### 4.2.1 Foundation Layer

**Criteria:**

- **Primary Role:** Layout primitives and spatial organization
- **Purpose:** Structure the page, define boundaries, control spacing
- **Characteristics:**
  - Minimal semantic meaning beyond structure
  - Focus on positioning, dimensions, and spatial relationships
  - Can be composed to build more complex layouts
  - Typically polymorphic (flexible `as` prop)

**Components:**

- **Layout Containers:** Box, Stack, Flex, Grid, Container, Center
- **Spatial Separation:** Divider (visual boundaries without semantic content)

**Key Distinction:** Divider belongs here because it's a **spatial primitive**, not content. It defines boundaries and hierarchy through visual separation, similar to how Box defines boundaries through spacing and borders.

---

#### 4.2.2 Content Layer

**Criteria:**

- **Primary Role:** Display semantic content and information
- **Purpose:** Present text, icons, images, and status information
- **Characteristics:**
  - Carries semantic meaning
  - Presents information to users
  - Minimal interactivity (read-only)
  - Focused on appearance and presentation

**Components:**

- **Typography:** Text (semantic text presentation)
- **Visual Elements:** Icon (symbolic representation)
- **Status Indicators:** Badge (status/state information)

**Key Distinction:** These components present information with inherent semantic meaning (text content, status, symbols).

---

#### 4.2.3 Interaction Layer

**Criteria:**

- **Primary Role:** User interaction and input
- **Purpose:** Enable user actions and form inputs
- **Characteristics:**
  - Interactive states (hover, active, focus, disabled)
  - Event handlers (onClick, onChange, onSubmit)
  - Keyboard navigation support
  - Form integration capabilities

**Components:**

- **Actions:** Button (primary interactive element)
- **Form Controls:** Input (text input), Label (form labels)

---

#### 4.2.4 Composition Layer

**Criteria:**

- **Primary Role:** Pre-built patterns combining multiple primitives
- **Purpose:** Common UI patterns with cohesive design
- **Characteristics:**
  - Composed of Foundation + Content + Interaction components
  - Enforces consistent patterns
  - Reduces boilerplate for common use cases
  - Exposes high-level props that control internal composition

**Components:**

- **Patterns:** Card (composite card pattern)

---

#### 4.2.5 Utility Layer

**Criteria:**

- **Primary Role:** Technical helpers and accessibility utilities
- **Purpose:** Solve technical challenges without visual representation
- **Characteristics:**
  - No visual appearance (or hidden)
  - Solve architectural/accessibility problems
  - Technical rather than design-focused
  - May not render visible DOM elements

**Components:**

- **Technical Helpers:** Portal (React portal wrapper)
- **Accessibility:** VisuallyHidden (screen reader only content)

---

#### 4.2.6 Decision Framework: Divider as Foundation

**Question:** Why is Divider in Foundation, not Content?

**Analysis:**

| Criterion               | Foundation (Divider) | Content (Text/Icon/Badge) |
| ----------------------- | -------------------- | ------------------------- |
| **Semantic Meaning**    | None (visual only)   | High (information)        |
| **Primary Purpose**     | Spatial separation   | Information display       |
| **Role in Layout**      | Structural boundary  | Content element           |
| **Standalone Value**    | Low (needs context)  | High (standalone info)    |
| **Composition Pattern** | Layout primitive     | Display component         |

**Decision:** Divider is a **spatial separation primitive** that defines boundaries and hierarchy through visual means, similar to how spacing and borders work in Box. It has no semantic content of its own - it merely separates other content.

**Comparison:**

- **Divider** → Like `margin` or `border` - structural, defines space
- **Badge** → Like `<span>` with text - semantic, conveys status information
- **Text** → Like `<p>` - semantic, presents content

**Real-World Analogy:**

- **Divider** = Wall or fence (defines space, no inherent meaning)
- **Badge** = Sign or label (conveys specific information)

---

### 4.3 Design Patterns

#### 4.3.1 Polymorphic Interactions

**Pattern:** All components accept an `as` prop to render as different HTML elements.

```tsx
<Button as="a" href="/dashboard">Go to Dashboard</Button>
<Box as="article">Article content</Box>
<Text as="h1" size="3xl">Page Title</Text>
```

**Benefits:**

- Semantic HTML flexibility
- Better accessibility and SEO
- No component duplication

---

#### 4.3.2 CSS Utilities System (Auto-Generated)

**Pattern:** Generate CSS utility classes at build time from config files.

```javascript
// button.utilities.config.cjs
module.exports = {
  utilities: {
    size: {
      sm: { padding: 'var(--lufa-component-button-padding-sm)' },
      md: { padding: 'var(--lufa-component-button-padding-md)' },
      lg: { padding: 'var(--lufa-component-button-padding-lg)' },
    },
  },
};
```

**Generated CSS:**

```css
/* Button.module.css */
.size-sm {
  padding: var(--lufa-component-button-padding-sm);
}
.size-md {
  padding: var(--lufa-component-button-padding-md);
}
.size-lg {
  padding: var(--lufa-component-button-padding-lg);
}
```

**Benefits:**

- Zero runtime cost (static CSS)
- Type-safe (Vite generates `.d.ts`)
- Token-based (single source of truth)

---

#### 4.3.3 Interaction API Pattern

**Decision:** Individual props (not styled-system `sx`)

```tsx
// ✅ Lufa approach
<Box padding="default" margin="compact" background="primary" />

// ❌ Styled-system approach (NOT USED)
<Box sx={{ padding: 4, margin: 2, bg: 'primary' }} />
```

**Benefits:**

- Better TypeScript autocomplete
- Self-documenting API
- Type-safe prop values

---

## 5. Architecture Decision Records (ADRs)

### 5.1 ADR Summary (14 total - All Implemented ✅)

| ADR     | Title                                      | Status      | Impact      |
| ------- | ------------------------------------------ | ----------- | ----------- |
| ADR-001 | Modes vs Themes Separation                 | Implemented | ⭐ Critical |
| ADR-002 | HTML Attributes Naming                     | Implemented | ⭐ Critical |
| ADR-003 | High-Contrast Token Strategy               | Implemented | High        |
| ADR-004 | Alpha/Opacity Token Architecture           | Implemented | Medium      |
| ADR-005 | Breakpoint Token Strategy                  | Implemented | Medium      |
| ADR-006 | Responsive Spacing Architecture            | Implemented | High        |
| ADR-007 | Zero-Value Token Handling                  | Implemented | Low         |
| ADR-008 | Responsive Typography Strategy             | Implemented | High        |
| ADR-009 | Letter-Spacing Token Architecture          | Implemented | Low         |
| ADR-010 | Extended Type Scale Strategy               | Implemented | Medium      |
| ADR-011 | Token Architecture - Immutable Foundations | Implemented | ⭐ Critical |
| ADR-012 | Foundation Component Naming & Scope        | Implemented | High        |
| ADR-013 | Token Metadata Simplification              | Implemented | High        |
| ADR-014 | Semantic-Primitive Direct Reference        | Implemented | —           |

**Critical ADRs** (must read for all developers):

- **[ADR-011](./adrs/ADR-011-IMPLEMENTED-token-architecture-primitives-immutable.md)**: Immutable Foundations - Foundation of token architecture
- **[ADR-001](./adrs/ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)**: Modes vs Themes - How theming works
- **[ADR-002](./adrs/ADR-002-IMPLEMENTED-html-attributes-naming.md)**: HTML Attributes - `data-mode` vs `data-theme`

**Full ADR Documentation:** [./adrs/](./adrs/) - All 14 ADRs with complete details

---

### 5.2 Key ADR Decisions

#### ADR-001: Modes vs Themes Separation

**Decision:** Separate `data-mode` (accessibility) from `data-theme` (branding)

**Why:**

- Standards alignment (W3C, WCAG)
- Clear package boundaries
- Independent versioning
- User control (mode preference vs brand choice)

**Implementation:**

```html
<html data-mode="dark" data-theme="ocean"></html>
```

---

#### ADR-002: HTML Attributes Naming

**Decision:** Use `data-mode` and `data-theme` (not `data-theme` for both)

**Why:**

- No attribute name conflicts
- Semantic clarity
- Standards alignment
- Backwards compatible

---

#### ADR-003: High-Contrast Token Strategy

**Decision:** Create 6 "on-X" tokens for WCAG AAA contrast on colored backgrounds

**Tokens:**

- `text-on-primary`, `text-on-secondary`
- `text-on-success`, `text-on-error`, `text-on-warning`, `text-on-info`

**Contrast Ratios:**

- White on colors: **7.5:1** (WCAG AAA)
- Black on yellow: **7.2:1** (WCAG AAA)

**Usage:**

```tsx
<Box background="primary" color="on-primary">
  <Text>High contrast text (7.5:1)</Text>
</Box>
```

---

#### ADR-011: Immutable Foundations

**Decision:** Foundations (Level 1) are immutable constants, never change with themes/modes

**Rules:**

- ❌ Foundations MUST NOT have `modes` metadata
- ❌ Interactions MUST NOT reference primitives directly
- ✅ All theming happens at semantic/component levels

**Why:**

- Semantic clarity (constants vs variables)
- Predictable behavior
- Flexible theming
- Industry standard (Material Design 3, Fluent UI)

---

## 6. Build System

### 6.1 Build Pipeline

```
Step 1: Tokens (Style Dictionary)
├── Input:  JSON tokens (DTCG format)
└── Output: CSS vars, JSON metadata

Step 2: Components (Vite Library Mode)
├── Input:  TSX components
└── Output: ES modules (one per source file), .d.ts types

Step 3: Documentation (Optional)
├── Storybook: 203 stories in 47 files
└── Docusaurus: API documentation

Step 4: Testing (Playwright CT)
├── 2506 tests listed across 4 projects
└── Run with `pnpm test`
```

---

### 6.2 Package Build Order (CRITICAL)

**Must be built in this order:**

```bash
pnpm ds:tokens:build       # 1. First (generates types)
pnpm ds:themes:build       # 2. Then themes
pnpm ds:main:build         # 3. Then components
pnpm ds:storybook:build    # 4. Then Storybook
```

**Why order matters:**

- Main imports `@grasdouble/lufa_design-system-tokens/tokens.css`
- Main imports `tokens-values.json` TypeScript types
- Storybook imports components from Main

**Failure mode:** Building main before tokens → "Cannot find module" error

---

### 6.3 Build Optimization

1. **No Minification in Library Build**
   - Consumers minify with their own tools
   - Smaller build times (~30% faster)

2. **ESM-Only Output**
   - Modern bundlers tree-shake ESM
   - Smaller bundle sizes

3. **Selective Externalization**
   - React externalized (peer dependency)
   - lucide-react bundled (prevents version conflicts)

4. **Pre-Build Utility Generation**
   - Utilities generated once before Vite build
   - No runtime cost

---

## 7. Testing Strategy

### 7.1 Five-Part Test Structure

Every component follows this pattern:

```typescript
test.describe('InteractionName', () => {
  // 1. Basic Rendering (~10% of tests)
  test('renders with default props', async ({ mount }) => { ... });

  // 2. Prop Variants (~40% of tests)
  test('applies size variant: sm', async ({ mount }) => { ... });
  test('applies color variant: primary', async ({ mount }) => { ... });

  // 3. User Interactions (~20% of tests)
  test('handles click events', async ({ mount }) => { ... });
  test('handles keyboard navigation', async ({ mount }) => { ... });

  // 4. Accessibility (~20% of tests)
  test('has correct ARIA attributes', async ({ mount }) => { ... });
  test('is keyboard accessible', async ({ mount }) => { ... });

  // 5. Visual Regression (~10% of tests)
  test('matches snapshot - light mode', async ({ mount }) => { ... });
  test('matches snapshot - dark mode', async ({ mount }) => { ... });
});
```

---

### 7.2 Test Coverage

| Project        | Tests    |
| -------------- | -------- |
| chromium-light | 1245     |
| chromium-dark  | 35       |
| firefox        | 613      |
| webkit         | 613      |
| **Total**      | **2506** |

**Technology:** Playwright Interaction Testing

- Real browser rendering (Chromium, Firefox, WebKit)
- Visual regression built-in
- Time-travel debugging

---

## 8. Accessibility Architecture

### 8.1 WCAG 2.1 AA Compliance

**Requirements:**

- ✅ Semantic HTML
- ✅ ARIA attributes
- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Focus indicators (≥3:1 contrast)
- ✅ Color contrast (≥4.5:1 text, ≥3:1 UI)
- ✅ Screen reader support

**Testing:**

- Playwright tests include accessibility checks
- `axe-core` integration for automated testing
- Manual keyboard navigation testing

---

### 8.2 Pattern "on-X" ([ADR-003](./adrs/ADR-003-IMPLEMENTED-high-contrast-token-strategy.md))

**Label on primary fill** (`semantic.interactive.action-primary-on`, verified in `tokens/dist/tokens.css`):

| Theme         | Fill               | Label    | Contrast |
| ------------- | ------------------ | -------- | -------- |
| Light         | blue-600 `#2563eb` | white    | 5.17:1   |
| Dark          | blue-400 `#60a5fa` | gray-900 | 6.98:1   |
| High-contrast | blue-300 `#93c5fd` | black    | 11.65:1  |

**Usage:**

```css
.button-primary {
  background: var(--lufa-semantic-interactive-action-primary-default);
  color: var(--lufa-semantic-interactive-action-primary-on); /* 5.17:1 light, 11.65:1 high-contrast */
}
```

---

### 8.3 High-Contrast Mode ([ADR-003](./adrs/ADR-003-IMPLEMENTED-high-contrast-token-strategy.md))

**Purpose:** Maximum contrast for visual impairments

**Implementation:**

- Black page (`hc-black` `#000000`), white text (`hc-white`, 21:1), light accents (`blue-300` `#93c5fd`, 11.65:1 on black). Saturated pure colours do not guarantee contrast and are not used.
- Control borders at 3:1 minimum; labels on filled surfaces at 4.5:1 minimum; text at 7:1
- System preference: `prefers-contrast: more`

**Example (matches `tokens/dist/tokens.css`):**

```css
[data-theme][data-mode='high-contrast'] {
  --lufa-core-color-neutral-background: var(--lufa-primitive-color-hc-black);
  --lufa-core-color-neutral-text-primary: var(--lufa-primitive-color-hc-white);
  --lufa-core-color-brand-primary-default: var(--lufa-primitive-color-blue-300);
}
```

---

## 9. Performance Architecture

### 9.1 Performance Metrics

| Metric                              | Target | Actual   | Status   |
| ----------------------------------- | ------ | -------- | -------- |
| **Bundle Size (minified, gzipped)** | <50KB  | 45.94 KB | ✅ Under |
| **Only `Button` (JS, gzipped)**     | <6KB   | 5.24 KB  | ✅ Under |

Measured by `node .github/actions/design-system-performance-budgets/measure-bundle-size.mjs`.

---

### 9.2 4-Level CSS Cascade Validation

**Decision:** ✅ Proceed with full 4-level architecture

**CSS Variable Resolution:**

```css
/* 4-level cascade */
--lufa-primitive-color-blue-600: #2563eb; /* Level 1 */
--lufa-core-color-brand-primary: var(--lufa-primitive-color-blue-600); /* Level 2 */
--lufa-semantic-ui-action-primary: var(--lufa-core-color-brand-primary); /* Level 3 */
--lufa-component-button-bg-primary: var(--lufa-semantic-ui-action-primary); /* Level 4 */
```

---

### 9.3 Build Performance

**Optimization Strategies:**

1. **No Minification:** Consumers minify
2. **ESM-Only:** Tree-shaking support
3. **Pre-Build Utilities:** Generated once, not at runtime
4. **CSS Modules:** Scoped styles, no runtime injection

**Build Times:**

- Tokens, components, Storybook (optional) and Playwright tests, in that order; timings are not recorded in the repo.

---

## 10. Validation & Quality Gates

### 10.1 CLI Validation Tool

**Package:** `@grasdouble/lufa_design-system-cli`

**Features:**

1. **Token Completeness:** every themeable token at the chosen level (`starter` by default, or `extended` or `advanced`) must be declared in the light, dark and high-contrast modes
2. **WCAG Contrast:** color pair checks (AA compliance)
3. **Format Validation:** Hex colors, dimensions, durations
4. **CSS var() Resolution:** Follows reference chains, detects circular refs

**Usage:**

```bash
# Validate custom theme
lufa-ds-cli theme-validate my-theme.css
```

---

### 10.2 CI/CD Quality Gates (3 Workflows)

**1. Component Validation**

- Quality gates (no hard-coded values, props documented)
- 2506 Playwright tests listed
- Linting (ESLint, Prettier)
- Type checking (TypeScript)

**2. Visual Regression**

- Screenshot comparisons in the Playwright suite
- Light + dark mode
- 4 projects (Chromium light and dark, Firefox, WebKit)

**3. Performance Budgets**

- Build time: under 30 s (fails the build)
- CSS cascade validation: under 1000 ms (warning only)
- Minified bundle (JS + CSS): 300 KB maximum (fails)
- Gzipped bundle: 50 KB maximum (fails)
- JavaScript of an app that imports only `Button`, gzipped: 6 KB maximum (fails)

---

### 10.3 Pre-Commit Hooks

**Husky + lint-staged:**

1. ESLint (code quality)
2. Prettier (formatting)
3. TypeScript type checking
4. Snapshot compression (pngquant ~70% reduction)

---

## 11. Extension Points

### 11.1 Adding New Interactions

**Required Files:**

1. `InteractionName.tsx` - Interaction implementation
2. `InteractionName.module.css` - Styles
3. `componentName.utilities.config.cjs` - Utility config
4. `InteractionName.stories.tsx` - Storybook stories
5. `InteractionName.spec.tsx` - Playwright tests

**Process:**

```bash
# 1. Create files
mkdir packages/design-system/main/src/components/NewInteraction

# 2. Generate utilities
pnpm --filter @grasdouble/lufa_design-system generate:utilities NewInteraction

# 3. Build
pnpm ds:main:build

# 4. Test
pnpm ds:test -- NewInteraction.spec.tsx

# 5. Create changeset
pnpm changeset
```

---

### 11.2 Adding New Token Levels

**Not recommended.** 4 levels are sufficient for most design systems.

If absolutely necessary:

1. Update token schema (`$extensions.lufa.level`)
2. Update Style Dictionary config
3. Update validation rules
4. Document in ADR

---

### 11.3 Adding New Themes

**Process:**

1. Create theme CSS file: `themes/my-theme.css`
2. Override brand tokens (6 minimum)
3. Validate with CLI: `lufa-ds-cli theme-validate my-theme.css`
4. Test across 3 modes (light, dark, high-contrast)
5. Add to themes package

**Minimum overrides (6 tokens):**

- `--lufa-core-color-brand-primary`
- `--lufa-core-color-brand-primary-hover`
- `--lufa-core-color-brand-secondary`
- `--lufa-core-color-brand-secondary-hover`
- Additional semantic tokens as needed

---

## 12. Documentation References

### 12.1 Key Documents

**Production Documentation:**

- `CHANGELOG.md` - Release history
- `PROJECT-COMPLETE.md` - Project summary
- `packages/design-system/_docs/releases/v0.11.0.md` - Release notes
- `_bmad-output/audits/performance-accessibility-audit-report.md` - Audit results

**Architecture Decision Records:**

- [./adrs/](./adrs/) - 11 Architecture Decision Records (local)
- `_bmad-output/archive/adrs/` - Historical archive (reference only)

**Development History (Archived):**

- `_bmad-output/archive/subjects/` - Feature development history
- `_bmad-output/archive/architecture/design-system-architecture.md` - Full architecture document (3200 lines)

**CI/CD Documentation:**

- `.github/workflows/README-validate-components.md`
- `.github/workflows/README-visual-regression.md`
- `.github/workflows/README-performance-budgets.md`

---

### 12.2 Quick Reference

**Commands:**

```bash
# Build all packages
pnpm ds:all:build

# Run tests
pnpm ds:test

# Update snapshots
pnpm ds:test:update-snapshots

# Validate custom theme
lufa-ds-cli theme-validate my-theme.css

# Start Storybook
pnpm ds:storybook:dev
```

**Key Concepts:**

- **Immutable Foundations** (ADR-011) - Level 1 tokens never change
- **Modes vs Themes** (ADR-001) - `data-mode` vs `data-theme`
- **Token-First Design** - No hard-coded values
- **Pattern "on-X"** (ADR-003) - WCAG AAA contrast pairs

---

## 13. Summary

### 13.1 Architecture Principles (Mandatory)

1. ⭐ **Immutable Foundations** - Level 1 tokens are constants
2. ⭐ **Separation of Modes and Themes** - `data-mode` ≠ `data-theme`
3. **Token-First Design** - No hard-coded values
4. **Composition Over Inheritance** - Build with primitives
5. **Accessibility by Default** - WCAG 2.1 AA compliance

### 13.2 Critical ADRs (Must Read)

- **ADR-011**: Immutable Foundations
- **ADR-001**: Modes vs Themes Separation
- **ADR-002**: HTML Attributes Naming
- **ADR-003**: High-Contrast Token Strategy

### 13.3 Key Deliverables

- ✅ 745 design tokens (4-level architecture)
- ✅ 49 exported components (2506 Playwright tests listed)
- ✅ 11 themes (default plus 10 bundled), in light, dark and high-contrast modes
- ✅ 45.94 KB gzipped bundle (budget: 50 KB)

---

**Last Updated:** 2026-01-26  
**Version:** 0.11.0  
**Status:** Production Ready ✅

**For questions or clarifications, refer to:**

- **ADRs:** [./adrs/](./adrs/) - All architectural decisions documented
