# Token Architecture

**Package**: `@grasdouble/lufa_design-system-tokens` | **Build Tool**: Style Dictionary 5 | **Format**: DTCG

---

## Token Hierarchy

```
┌─────────────────────────────────────────────────────────┐
│  Level 4: COMPONENT TOKENS                               │
│  Component-specific tokens (button, card, input, etc.)  │
│              ↓ references ↓                              │
├─────────────────────────────────────────────────────────┤
│  Level 3: SEMANTIC TOKENS                                │
│  Context-specific tokens (ui, interactive, typography)  │
│              ↓ references ↓                              │
├─────────────────────────────────────────────────────────┤
│  Level 2: CORE TOKENS                                    │
│  Global design decisions (brand, neutral, layout, typo) │
│              ↓ references ↓                              │
├─────────────────────────────────────────────────────────┤
│  Level 1: PRIMITIVE TOKENS                               │
│  Foundation values (colors, spacing, typography, etc.)  │
└─────────────────────────────────────────────────────────┘
```

The number of tokens of each level is in `dist/token-statistics.json` after a build, and in the [README](../README.md) of the package.

---

## The 4 Levels

### Level 1 — Primitives

Raw values that **never change** across themes or modes. The "paint catalog" of the system.

| Category         | Description                                            |
| ---------------- | ------------------------------------------------------ |
| **Colors**       | 6 palettes from 50 to 900, high-contrast colors, alpha |
| **Shadow**       | 6 elevation levels with full `box-shadow` values       |
| **Typography**   | Families, sizes, weights, line heights, letter spacing |
| **Spacing**      | Scale from 0px to 96px (4px base)                      |
| **Motion**       | Durations and easings for animations                   |
| **Height**       | Component fixed heights                                |
| **Radius**       | Rounding from none to full (9999px)                    |
| **Breakpoint**   | xs (320px) → 2xl (1536px)                              |
| **Icon Size**    | xs, sm, md, lg, xl                                     |
| **Border Width** | thin, base, thick                                      |
| **Opacity**      | disabled, placeholder, loading                         |
| **Layout**       | Sidebar width, content width                           |

**Rules**: Strictly immutable · no `modes` · no `themeable` property · raw values only, no reference to another primitive

```json
{
  "primitive": {
    "color": { "blue": { "600": { "$value": "#2563eb", "$type": "color" } } },
    "spacing": { "16": { "$value": "16px", "$type": "dimension" } }
  }
}
```

---

### Level 2 — Core

Global design decisions that reference primitives. They hold most of the mode-specific values. Brand colors, neutral palette, layout, typography aliases.

| Category            | Description                                               |
| ------------------- | --------------------------------------------------------- |
| **Layout**          | Page padding, section gaps, container widths (responsive) |
| **Typography**      | Font families, weights, sizes for common contexts         |
| **Feedback Colors** | Success, error, warning, info + variants                  |
| **Alpha Colors**    | Transparent black and white                               |
| **Neutral Colors**  | Backgrounds, surfaces, borders, text hierarchy            |
| **Brand Colors**    | Primary/secondary with hover/active states                |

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

`$value` is the light value. `modes` never contains `light` ([ADR-013](../../_docs/adrs/ADR-013-IMPLEMENTED-token-metadata-simplification.md)).

---

### Level 3 — Semantic

Context-specific tokens named by purpose, not by value. Usable across multiple components.

| Category        | Description                                                   |
| --------------- | ------------------------------------------------------------- |
| **UI**          | Text, background, border, spacing, radius, shadow, transition |
| **Interactive** | Actions, links, text, borders and focus, in their states      |
| **Effect**      | Glow                                                          |
| **Typography**  | Heading h1-h6, body variants, caption, label                  |
| **Z-Index**     | Modal, popover, toast, sticky stacking layers                 |
| **Layout**      | Breakpoints                                                   |

**References**: core tokens, or primitives that are not colors ([ADR-014](../../_docs/adrs/ADR-014-IMPLEMENTED-semantic-primitive-direct-reference-exception.md)). A color always goes through the core level.

**Label colors on fills — "on" tokens**: each filled action has the color of its label, with a contrast of at least 4.5:1 in every mode:

```css
/* Text on a primary fill */
background: var(--lufa-semantic-interactive-action-primary-default);
color: var(--lufa-semantic-interactive-action-primary-on);
```

---

### Level 4 — Component

Component-specific tokens that reference semantic tokens, or other component tokens. One component per file, in `src/component/`.

| Component      | Description                                       |
| -------------- | ------------------------------------------------- |
| **Button**     | Backgrounds, text and borders by type and variant |
| **Card**       | Padding, radius, shadow, border                   |
| **Input**      | Height, padding, border, all interaction states   |
| **Form Field** | Gap and message typography                        |
| **Modal**      | Width, padding, backdrop, spacing                 |
| **Badge**      | Color, size, typography for all variants          |
| **Alert**      | Padding, border, colors of each variant           |
| **Accordion**  | Border color, padding, indicator                  |
| **Tooltip**    | Padding, radius, shadow, arrow, animation         |
| **Popover**    | Surface, border, shadow, arrow                    |
| **Divider**    | Width, color, spacing variants                    |
| **Container**  | Max-width, padding                                |
| **Shared**     | Focus outline, icon sizes, divider, transitions   |

---

## Decision Tree: Where Does My Token Belong?

```
START: I need a new token
│
├─ Does the value NEVER change across themes?
│  └─ YES → PRIMITIVE (new color shade, new spacing step)
│
├─ Is it a global brand/layout/typography decision?
│  └─ YES → CORE (brand color, layout spacing)
│
├─ Is it used by ONLY ONE component?
│  └─ YES → COMPONENT (button-specific padding, card-specific radius)
│
└─ Is it a general UI pattern across multiple components?
   └─ YES → SEMANTIC (disabled-opacity, hover transition, backdrop blur)
```

---

## Naming Conventions

### CSS Variable Format

```
--lufa-{level}-{category}-{name}[-{variant}][-{state}]
```

| Level     | Example                                                                 |
| --------- | ----------------------------------------------------------------------- |
| Primitive | `--lufa-primitive-color-blue-600`                                       |
| Core      | `--lufa-core-color-brand-primary-default`                               |
| Semantic  | `--lufa-semantic-ui-text-primary`                                       |
| Component | `--lufa-component-button-type-solid-variant-primary-background-default` |

### Key Rules

1. **Semantic over visual** at levels 2–4: name by _purpose_, not by _appearance_
   - ✅ `button.type.solid.variant.primary.background` — ❌ `button.blue.background`
2. **State variants** follow this order: `default` → `hover` → `active` → `focus` → `disabled`
3. **Paths use kebab-case** (no camelCase, no spaces)
4. **`themeable`** in `$extensions.lufa`: `true` when a theme may change the token
   - It then needs a `themeLevel`: `starter`, `extended` or `advanced`. Without `themeable: true`, there is no `themeLevel`
   - A primitive never has it
5. **Never write** `level`, `modeAware` or `modes.light` ([ADR-013](../../_docs/adrs/ADR-013-IMPLEMENTED-token-metadata-simplification.md))

### DTCG Token Format

```json
{
  "token-name": {
    "$value": "...",
    "$type": "color | dimension | fontFamily | fontWeight | number | shadow | duration | cubicBezier",
    "$description": "Purpose of the token, in English",
    "$extensions": {
      "lufa": {
        "category": "Group of the token, such as color, brand, ui or button",
        "themeable": true,
        "themeLevel": "starter | extended | advanced"
      }
    }
  }
}
```

---

## Viewport Adaptation Strategy

Two approaches — **never mix them on the same token**:

| Approach       | Method        | Used For                                            |
| -------------- | ------------- | --------------------------------------------------- |
| **Fluid**      | CSS `clamp()` | Font sizes from `2xl` to `8xl`, some layout spacing |
| **Responsive** | Media queries | Layout spacing, with one token for each breakpoint  |
| **Fixed**      | Static value  | Components, body text, UI elements                  |

### Fluid (clamp)

Headings scale smoothly across all viewport widths with a single declaration:

```css
font-size: clamp(2rem, 1.5rem + 2vw, 3rem);
/* → Scales from 32px to 48px, no media queries needed */
```

| Token | Min  | Max  | Use Case          |
| ----- | ---- | ---- | ----------------- |
| `2xl` | 20px | 24px | H4 headings       |
| `3xl` | 24px | 30px | H3 headings       |
| `4xl` | 28px | 36px | H2 headings       |
| `5xl` | 32px | 48px | H1 headings       |
| `6xl` | 40px | 60px | Hero titles       |
| `7xl` | 48px | 72px | Marketing display |
| `8xl` | 64px | 96px | Landing heroes    |

Four layout tokens are fluid too: `container.gutter.fluid`, `hero.padding.fluid`, `page.margin.fluid` and `section.gap.fluid`, in `core.layout`.

### Responsive (media queries) — Layout Only

Layout spacing changes at defined breakpoints with discrete values. `tokens.css` contains no media query: the consumer writes them.

```css
padding: var(--lufa-core-layout-page-padding-base); /* 16px */

@media (min-width: 768px) {
  padding: var(--lufa-core-layout-page-padding-md); /* 24px */
}

@media (min-width: 1024px) {
  padding: var(--lufa-core-layout-page-padding-lg); /* 32px */
}
```

Available groups: `page-padding`, `section-gap`, `container-gutter`, `header-height`, `modal-padding` — each with `{base|md|lg}` variants.

### Decision

```
Need viewport adaptation?
├─ Typography (font-size, 20px+)?  → FLUID tokens (2xl–8xl)
├─ Layout spacing?                 → RESPONSIVE tokens ({base|md|lg}) or FLUID (fluid)
└─ Everything else?                → FIXED value
```

---

## Build System

```bash
# Validate tokens (modes, metadata, themeLevel, references between levels)
pnpm validate:tokens

# Build: validate → clean → style-dictionary → merge → statistics → size check
pnpm build

# Check the size of dist/ and of its large files (budgets in scripts/check-package-size.mjs)
pnpm check:size
```

**Custom Style Dictionary transforms** (registered in `style-dictionary.config.js`):

| Transform                     | Purpose                                        |
| ----------------------------- | ---------------------------------------------- |
| `size/rem/fluid`              | Handles `clamp()` fluid values in `size/rem`   |
| `shadow/css/shorthand-custom` | Builds `box-shadow` shorthand without warnings |

**Generated outputs** (`dist/`):

| File                        | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `tokens.css`                | CSS custom properties                             |
| `tokens-values.json`        | Nested token values (JS/TS import)                |
| `tokens-metadata.json`      | Full DTCG metadata (tooling, docs)                |
| `tokens.map.json`           | VSCode extension token map                        |
| `tokens-source-merged.json` | Every source file in one, references not resolved |
| `token-statistics.json`     | Number of tokens by level                         |
| `themeable-tokens*.css`     | Templates for theme authors                       |

---

## Adding New Tokens — Checklist

- [ ] Token placed at correct level (use decision tree above)
- [ ] Follows DTCG format (`$value`, `$type`, `$description`)
- [ ] `$description` is meaningful, in English
- [ ] `themeable: true` comes with a `themeLevel`, and a primitive has neither
- [ ] Path uses kebab-case
- [ ] Runs `pnpm validate:tokens` with 0 errors
- [ ] Runs `pnpm build` with 0 warnings

---

**Related**: [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) · [TOKENS.md](./TOKENS.md) · [USAGE.md](./USAGE.md)
