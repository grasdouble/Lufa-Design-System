# Lufa Design System - Architecture Documentation

**Status:** Production Ready ✅  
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
| **Test Coverage**    | Playwright CT (see config)   | ✅ Complete |
| **Accessibility**    | WCAG 2.1 AA target           | ✅ Complete |
| **Bundle Size**      | Budgets checked on CI (9.1)  | ✅ Complete |
| **ADRs Implemented** | 14/14                        | ✅ Complete |

---

## Table of Contents

1. [Foundational Principles](#1-foundational-principles)
2. [Token Architecture](#2-token-architecture)
3. [Theming System](#3-theming-system)
4. [Interaction Architecture](#4-interaction-architecture)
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

**Principle:** Foundation tokens (Level 1) are **immutable constants** that never change with themes or modes. Theming and mode switching happen at the core, semantic and component levels.

**Rationale:**

- **Semantic Clarity:** Foundations = "paint catalog" (all available colors), Semantic = "paint choices" (which colors to use where)
- **Predictable Behavior:** `primitive.color.blue.600` always = `#2563eb`, regardless of theme or mode
- **Flexible Theming:** Themes override core, semantic and component tokens, not primitives. Multiple themes can reference same primitives differently.

**Rules:**

- ❌ Foundations MUST NOT have `modes` metadata
- ❌ Foundations MUST NOT have a `themeable` property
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

// ✅ CORRECT - Core with modes
{
  "core": {
    "color": {
      "brand": {
        "primary": {
          "default": {
            "$value": "{primitive.color.blue.600}", // Light mode
            "$extensions": {
              "lufa": {
                "modes": {
                  "dark": "{primitive.color.blue.400}", // ✅ Different primitive
                  "high-contrast": "{primitive.color.blue.300}"
                }
              }
            }
          }
        }
      }
    }
  }
}
```

**Validation:** `pnpm ds:tokens:validate:tokens` enforces this. The build of the tokens runs it first.

---

### 1.2 Separation of Modes and Themes ⭐ CRITICAL

> **[ADR-001](./adrs/ADR-001-IMPLEMENTED-modes-vs-themes-separation.md)**: Modes vs Themes Separation  
> **[ADR-002](./adrs/ADR-002-IMPLEMENTED-html-attributes-naming.md)**: HTML Attributes Naming Convention

**Principle:** Modes (accessibility) and Themes (branding) are **orthogonal architectural concepts** managed separately.

**Definitions:**

| Concept    | Purpose        | Values                               | Applied via  | Package  |
| ---------- | -------------- | ------------------------------------ | ------------ | -------- |
| **Modes**  | Accessibility  | `light` \| `dark` \| `high-contrast` | `data-mode`  | `tokens` |
| **Themes** | Brand variants | `default` \| `ocean` \| `forest` ... | `data-theme` | `themes` |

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
  --lufa-core-color-brand-primary-default: #0e7490;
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
  padding: 0 var(--lufa-semantic-ui-spacing-default);
  color: var(--lufa-component-button-type-solid-variant-primary-text);
  background: var(--lufa-component-button-type-solid-variant-primary-background-default);
}
```

**Enforcement:**

- `pnpm ds:main:validate:components` rejects hard-coded values, and primitive or core tokens. CI runs it in strict mode
- `pnpm ds:main:validate:token-usage` rejects tokens that do not exist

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
// Center composes Box
<Center inline>
  <Icon name="check" />
</Center>;

// Internally (simplified):
function Center({ inline, className, ...props }) {
  return <Box className={clsx(styles.center, inline && styles.inline, className)} {...props} />;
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

**Label colors on fills ("on" tokens):**

- Label colour on primary fills is `semantic.interactive.action.primary.on` (high-contrast: `hc-black` on `blue-300`, 11.65:1)
- Label colours on fills meet **4.5:1+**; text on the high-contrast page meets **7:1+** (WCAG AAA, [ADR-003](./adrs/ADR-003-IMPLEMENTED-high-contrast-token-strategy.md))

**Testing:**

- Playwright accessibility tests: `axe-core` on every component, in the three modes of the default theme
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

- Interaction tokens reference semantic tokens, or other interaction tokens
- Semantic tokens reference core tokens, or other semantic tokens
- Core tokens reference primitives, or other core tokens
- **Exception ([ADR-014](./adrs/ADR-014-IMPLEMENTED-semantic-primitive-direct-reference-exception.md)):** semantic tokens MAY reference a primitive that is not a color, such as spacing, radius or motion. A color always goes through the core level
- Interactions can ONLY use Level 3 (Semantic) or Level 4 (Interaction) tokens

`pnpm ds:tokens:validate:tokens` reports a reference that breaks these rules as a warning.

---

### 2.2 Level 1: Foundation Tokens (184 tokens)

**Purpose:** Immutable constants representing raw design values.

**Characteristics:**

- ❌ No `modes` metadata
- ❌ No `themeable` property
- ✅ Raw values only (`#3b82f6`, `16px`, `600`, etc.)
- ✅ Non-semantic naming (`blue.600`, not `primary`)

**Categories:**

| Category       | Examples                                                            |
| -------------- | ------------------------------------------------------------------- |
| **Colors**     | `blue.50` → `blue.900`, `gray.50` → `gray.900`, `hc.black`          |
| **Spacing**    | Named by their size in pixels: `0`, `4`, `8`, `12`, `16`, ..., `96` |
| **Typography** | Font sizes (`xs` → `8xl`), weights (`normal` → `bold`)              |
| **Shadows**    | `none`, `sm`, `base`, `md`, `lg`, `xl`                              |
| **Radius**     | `none`, `sm`, `base`, `md`, `lg`, `xl`, `2xl`, `full`               |
| **Motion**     | Durations, easings                                                  |
| **Others**     | Border widths, breakpoints, heights, icon sizes, layout, opacity    |

**Example:**

```json
{
  "primitive": {
    "color": {
      "blue": {
        "600": {
          "$value": "#2563eb",
          "$type": "color",
          "$description": "Dark blue - primary hover",
          "$extensions": {
            "lufa": {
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

| Category            | Description                                             |
| ------------------- | ------------------------------------------------------- |
| **Brand Colors**    | Primary, secondary and their states, visited links      |
| **Neutral Colors**  | Background, surfaces, borders, text                     |
| **Feedback Colors** | Success, error, warning, info                           |
| **Alpha Colors**    | Transparent black and white                             |
| **Layout**          | Page padding, section and grid gaps, containers, header |
| **Typography**      | Font families, weights, sizes                           |

**Multi-Mode Support:**

- Some tokens have mode-specific values
- `$value` is the light value. `modes` contains only `dark` and `high-contrast` ([ADR-013](./adrs/ADR-013-IMPLEMENTED-token-metadata-simplification.md))
- The level comes from the path, and is never written in the token

**Example:**

```json
{
  "core": {
    "color": {
      "brand": {
        "primary": {
          "default": {
            "$value": "{primitive.color.blue.600}",
            "$type": "color",
            "$extensions": {
              "lufa": {
                "category": "brand",
                "role": "action",
                "modes": {
                  "dark": "{primitive.color.blue.400}",
                  "high-contrast": "{primitive.color.blue.300}"
                },
                "themeable": true,
                "themeLevel": "starter"
              }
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

- ✅ References core tokens via `{core.*}`, or primitives that are not colors (ADR-014)
- ✅ UI-specific naming (`interactive.action.primary`, `ui.background.page`)
- ✅ Direct usage in components

**Categories:**

| Category               | Description                                                       |
| ---------------------- | ----------------------------------------------------------------- |
| **Interactive States** | Actions, links, borders, text and focus, in their states          |
| **UI Context**         | Backgrounds, text, borders, spacing, radius, shadows, transitions |
| **Typography**         | Headings (h1-h6), body, caption, label                            |
| **Z-Index Scale**      | Layering system                                                   |
| **Layout**             | Breakpoints                                                       |
| **Effects**            | Glow                                                              |

**Example:**

```json
{
  "semantic": {
    "interactive": {
      "action": {
        "primary": {
          "default": {
            "$value": "{core.color.brand.primary.default}",
            "$type": "color",
            "$extensions": {
              "lufa": {
                "category": "interactive",
                "subcategory": "action",
                "themeable": true,
                "themeLevel": "extended"
              }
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

One JSON file per component in `tokens/src/component/`, such as `button.json` or `input.json`. `shared.json` has the tokens that several components use.

**Example:**

```json
{
  "component": {
    "button": {
      "type": {
        "solid": {
          "variant": {
            "primary": {
              "background": {
                "default": {
                  "$value": "{semantic.interactive.action.primary.default}",
                  "$type": "color",
                  "$extensions": {
                    "lufa": {
                      "category": "button",
                      "variant": "solid-primary",
                      "themeable": true,
                      "themeLevel": "advanced"
                    }
                  }
                }
              }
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
--lufa-primitive-spacing-4: 0.25rem;

/* Level 2: Core */
--lufa-core-color-brand-primary-default: var(--lufa-primitive-color-blue-600);

/* Level 3: Semantic */
--lufa-semantic-interactive-action-primary-default: var(--lufa-core-color-brand-primary-default);

/* Level 4: Interaction */
--lufa-component-button-type-solid-variant-primary-background-default: var(
  --lufa-semantic-interactive-action-primary-default
);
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
        │ Package: tokens                   │ • sunset
        │                                   │ • nordic
        │                                   │ • volcano
        │                                   │ • coffee
        │                                   │ • volt
        │                                   │ • steampunk
        │                                   │
        │                                   │ Applied: data-theme
        │                                   │ Package: themes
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
[data-theme],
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

**Available Themes (11 total, default plus 10 bundled):** Default, Ocean 🌊, Forest 🌲, Matrix 💾, Cyberpunk 🎆, Sunset 🌅, Nordic ❄️, Volcano 🌋, Coffee ☕, Volt ⚡ and Steampunk ⚙️. The [themes README](../themes/README.md) describes each one. Their colors are in `themes/src/`.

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

- Override core tokens, such as the brand colors
- The semantic and component tokens that reference them update automatically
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

**Purpose:** Clear guidelines for categorizing components into layers. The lists below are the components of each folder of `main/src`.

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

- **Layout Containers:** Box, Stack, Cluster, Flex, Grid, Container, Center, Bleed, AspectRatio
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
- **Navigation Text:** Link
- **Structured Data:** Table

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

- **Actions:** Button, IconButton
- **Form Controls:** Input, Textarea, Select, Checkbox, RadioGroup, Switch
- **Form Structure:** FormField, Label
- **Disclosure:** Accordion

Three other folders group interactive components by their purpose: **feedback** (Alert, Spinner, Toaster), **overlay** (Modal, Tooltip, Popover, DropdownMenu) and **navigation** (Breadcrumb, DotNav, Pagination, Tabs).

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

**Pattern:** The layout, text and other single-element components accept an `as` prop to render as different HTML elements. `playwright/src/foundation/ElementContract.spec.tsx` tests the main ones. Components with a fixed structure, such as `Input`, `Modal` or `Table`, do not.

```tsx
<Button as="a" href="/dashboard">Go to Dashboard</Button>
<Box as="article">Article content</Box>
<Text as="h1" variant="h1">Page Title</Text>
```

**Benefits:**

- Semantic HTML flexibility
- Better accessibility and SEO
- No component duplication

---

#### 4.3.2 CSS Utilities System (Auto-Generated)

**Pattern:** Generate CSS utility classes at build time from config files.

```javascript
// button.utilities.config.cjs (excerpt)
module.exports = {
  component: 'Button',
  outputFile: 'Button.module.css',

  utilities: {
    size: {
      property: ['height', 'padding-left', 'padding-right', 'font-size'],
      values: {
        md: [
          'var(--lufa-semantic-ui-height-md)',
          'var(--lufa-semantic-ui-spacing-default)',
          'var(--lufa-semantic-ui-spacing-default)',
          'var(--lufa-semantic-typography-button)',
        ],
      },
    },
  },
};
```

**Generated CSS:**

```css
/* Button.module.css */
.size-md {
  height: var(--lufa-semantic-ui-height-md);
  padding-left: var(--lufa-semantic-ui-spacing-default);
  padding-right: var(--lufa-semantic-ui-spacing-default);
  font-size: var(--lufa-semantic-typography-button);
}
```

**Benefits:**

- Zero runtime cost (static CSS)
- Same values for the props and the CSS
- Token-based (single source of truth)

---

#### 4.3.3 Interaction API Pattern

**Decision:** Individual props (not styled-system `sx`)

```tsx
// ✅ Lufa approach
<Box padding="default" margin="compact" background="surface" />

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

**Decision:** Every core color has an explicit high-contrast value. Since the amendment of 2026-12-28, the high-contrast page is black with light text

**Minimum contrast in high-contrast mode:**

- Text and links: **7:1** (WCAG AAA)
- Labels on filled controls: **4.5:1**
- Focus rings and control borders: **3:1**

**Usage:**

```css
/* Contrast by mode: see 8.2 */
.button-primary {
  background: var(--lufa-semantic-interactive-action-primary-default);
  color: var(--lufa-semantic-interactive-action-primary-on);
}
```

---

#### ADR-011: Immutable Foundations

**Decision:** Foundations (Level 1) are immutable constants, never change with themes/modes

**Rules:**

- ❌ Foundations MUST NOT have `modes` metadata
- ❌ Interactions MUST NOT reference primitives directly
- ✅ All theming happens at the core, semantic and component levels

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
└── Output: CSS variables, theme templates, JSON values and metadata

Step 2: Themes (copy script)
├── Input:  One CSS file per theme
└── Output: The same files in dist/

Step 3: Components (Vite Library Mode)
├── Input:  TSX components, and the tokens.css of step 1
└── Output: ES modules (one per source file), bundle.mjs, style.css, .d.ts types

Step 4: Documentation
├── Storybook: component stories
└── Docusaurus: guides and API documentation

Step 5: Testing (Playwright CT)
├── Projects defined in `playwright-ct.config.ts`
└── Run with `pnpm ds:playwright:ci`
```

`pnpm ds:all:build` runs steps 1 to 4. The CLI has its own build, `pnpm ds:cli:build`. See [Build Configuration](./build-configuration.md) for the details.

---

### 6.2 Package Build Order (CRITICAL)

**Must be built in this order:**

```bash
pnpm ds:tokens:build       # 1. First
pnpm ds:themes:build       # 2. Then themes
pnpm ds:main:build         # 3. Then components
pnpm ds:storybook:build    # 4. Then Storybook
pnpm ds:docusaurus:build   # 5. Then Docusaurus
```

**Why order matters:**

- Main imports `@grasdouble/lufa_design-system-tokens/tokens.css`
- Storybook and Docusaurus import the tokens, the themes and the components
- The `exports` of the packages point to `dist/`

**Failure mode:** Building main before tokens → the import of `tokens.css` does not resolve

---

### 6.3 Build Optimization

1. **No JavaScript Minification in Library Build**
   - Consumers minify with their own tools
   - Exceptions: `style.css`, and `bundle.mjs` for a CDN, are minified

2. **ESM-Only Output, One File per Module**
   - Consumers drop the components they do not import

3. **Selective Externalization**
   - React externalized (peer dependency)
   - lucide-react bundled (consumers do not install it)

4. **Pre-Build Utility Generation**
   - Utilities generated once before Vite build
   - No runtime cost

---

## 7. Testing Strategy

### 7.1 Five-Part Test Structure

These are the usual parts of a component spec. Some components have no visual regression test:

```typescript
test.describe('InteractionName', () => {
  // 1. Basic Rendering
  test('renders with default props', async ({ mount }) => { ... });

  // 2. Prop Variants
  test('applies size variant: sm', async ({ mount }) => { ... });
  test('applies color variant: primary', async ({ mount }) => { ... });

  // 3. User Interactions
  test('handles click events', async ({ mount }) => { ... });
  test('handles keyboard navigation', async ({ mount }) => { ... });

  // 4. Accessibility
  test('has correct ARIA attributes', async ({ mount }) => { ... });
  test('is keyboard accessible', async ({ mount }) => { ... });

  // 5. Visual Regression
  test('matches snapshot - light mode', async ({ mount }) => { ... });
  test('matches snapshot - dark mode', async ({ mount }) => { ... });
});
```

---

### 7.2 Test Coverage

Projects and their specs are defined in `playwright/playwright-ct.config.ts`.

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
- Keyboard navigation tests

---

### 8.2 Pattern "on-X"

Each filled action has its label color: `semantic.interactive.action.<intent>.on`, for `primary`, `secondary`, `success`, `destructive`, `warning`, `info` and `neutral`.

**Label on primary fill** (`semantic.interactive.action.primary.on`, verified in `tokens/dist/tokens.css`):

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

| Metric                              | Budget   |
| ----------------------------------- | -------- |
| **Bundle Size (minified, gzipped)** | <= 50 KB |
| **Only `Button` (JS, gzipped)**     | <= 6 KB  |

The budgets are in `.github/actions/design-system-performance-budgets/budgets.json`, and CI fails above them. To measure the current sizes, build main, then run `node .github/actions/design-system-performance-budgets/measure-bundle-size.mjs` from the root.

---

### 9.2 4-Level CSS Cascade Validation

**Decision:** ✅ Proceed with full 4-level architecture

**CSS Variable Resolution:**

```css
/* 4-level cascade */

/* Level 1 */
--lufa-primitive-color-blue-600: #2563eb;
/* Level 2 */
--lufa-core-color-brand-primary-default: var(--lufa-primitive-color-blue-600);
/* Level 3 */
--lufa-semantic-interactive-action-primary-default: var(--lufa-core-color-brand-primary-default);
/* Level 4 */
--lufa-component-button-type-solid-variant-primary-background-default: var(
  --lufa-semantic-interactive-action-primary-default
);
```

---

### 9.3 Build Performance

**Optimization Strategies:**

1. **No JavaScript Minification:** Consumers minify
2. **ESM-Only:** Tree-shaking support
3. **Pre-Build Utilities:** Generated once, not at runtime
4. **CSS Modules:** Scoped styles, no runtime injection

**Build Times:**

- CI measures the build of tokens, themes and main together, and fails above the budget of `budgets.json`.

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

### 10.2 CI/CD Quality Gates

**1. Component Validation**

- Quality gates (no hard-coded values, props documented)
- Playwright component tests
- Linting (ESLint, Prettier)
- Type checking (TypeScript)

**2. Visual Regression**

- Screenshot comparisons in the Playwright suite
- Light + dark mode
- 2 projects: `chromium-light` and `chromium-dark`. Firefox and WebKit take no screenshots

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
4. Snapshot compression (`oxipng`, lossless)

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
# 1. Create files, in the folder of the category
mkdir packages/design-system/main/src/<category>/NewInteraction

# 2. Add the utility config to COMPONENT_CONFIGS in main/scripts/generate-utilities.cjs, then generate
pnpm --filter @grasdouble/lufa_design-system generate:utilities NewInteraction

# 3. Build
pnpm ds:main:build

# 4. Test (without `--` before the file name: it would run every test)
pnpm ds:playwright:ci NewInteraction.spec.tsx

# 5. Create changeset
pnpm changeset
```

---

### 11.2 Adding New Token Levels

**Not recommended.** 4 levels are sufficient for most design systems.

If absolutely necessary:

1. Update the level inferred from the path, in `tokens/build/validators/token-consistency.js`
2. Update Style Dictionary config
3. Update validation rules
4. Document in ADR

---

### 11.3 Adding New Themes

**Process:**

1. Create the theme CSS file: `themes/src/my-theme.css`
2. Override every themeable token of the chosen level (see 3.5)
3. Validate with CLI: `lufa-ds-cli theme-validate my-theme.css`
4. Test across 3 modes (light, dark, high-contrast)
5. Add to themes package

**Required tokens:** `lufa-ds-cli theme-template --output-name my-theme` creates a file with every token of the `starter` level, in the three modes. The brand colors are, for example:

- `--lufa-core-color-brand-primary-default`
- `--lufa-core-color-brand-primary-hover`
- `--lufa-core-color-brand-secondary-default`
- `--lufa-core-color-brand-secondary-hover`

---

## 12. Documentation References

### 12.1 Key Documents

**Production Documentation:**

- `CHANGELOG.md` in each package - Release history
- [Build Configuration](./build-configuration.md) - Build, outputs, workflows
- [Token Architecture](../tokens/_docs/ARCHITECTURE.md) - Token levels and conventions

**Architecture Decision Records:**

- [./adrs/](./adrs/) - 14 Architecture Decision Records

**CI/CD Documentation:**

- [Playwright CI/CD](../playwright/_docs/ci-cd.md)
- [Performance Budgets](../../../.github/actions/design-system-performance-budgets/README.md)

---

### 12.2 Quick Reference

**Commands:**

```bash
# Build tokens, themes, main, Storybook and Docusaurus
pnpm ds:all:build

# Run tests
pnpm ds:playwright:ci

# Update snapshots
pnpm ds:playwright:update-snapshots

# Validate custom theme
lufa-ds-cli theme-validate my-theme.css

# Start Storybook
pnpm ds:storybook:dev
```

**Key Concepts:**

- **Immutable Foundations** (ADR-011) - Level 1 tokens never change
- **Modes vs Themes** (ADR-001) - `data-mode` vs `data-theme`
- **Token-First Design** - No hard-coded values
- **Pattern "on-X"** - Label colors for filled actions, 4.5:1 or more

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
- ✅ 49 exported components (Playwright component tests)
- ✅ 11 themes (default plus 10 bundled), in light, dark and high-contrast modes
- ✅ Size budgets checked on CI (see 9.1)

---

**For questions or clarifications, refer to:**

- **ADRs:** [./adrs/](./adrs/) - All architectural decisions documented
