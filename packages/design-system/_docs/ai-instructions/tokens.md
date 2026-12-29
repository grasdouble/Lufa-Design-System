# AI Instructions: Design Tokens

## Context

You are generating or modifying design tokens for the Lufa Design System. These tokens are the source of truth for all design values (colors, spacing, typography, etc.) and are processed by **Style Dictionary**.

> **Schema version:** ADR-013 (simplified metadata). The old ADR-011 schema required `level`, `themeable: false`, `modeAware`, and `modes.light` — **all removed**. See "What Changed" below. `pnpm ds:tokens:validate:tokens` checks these rules.

## File Structure & Format

- **Format**: JSON standard (Style Dictionary format).
- **Location**: `packages/design-system/tokens/src/`
- **Organization**:
  - `primitives/`: Raw constants (hex codes, raw pixels). NEVER referenced directly in components.
  - `core/`: Brand identity + mode-aware semantic foundations. The "what changes by dark mode" layer.
  - `semantic/`: Intent-based UI tokens. References `core/`, or a primitive that is not a color. Rarely defines its own modes.
  - `component/`: Component-specific tokens. References `semantic/` or another component token, never `core/` or `primitive/`.

### Real file structure

```
tokens/src/
├── primitives/
│   ├── color.json               # All raw color values (grays, blues, purples, hc.*)
│   ├── spacing.json             # Spacing scale (0, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96)
│   ├── radius.json              # Border radius scale (none, sm, base, md, lg, xl, 2xl, full)
│   ├── typography-font-sizes.json
│   ├── typography-font-families.json
│   ├── typography-font-weights.json
│   ├── typography-line-heights.json
│   ├── typography-letter-spacing.json
│   ├── shadow.json
│   ├── motion.json
│   ├── opacity.json
│   ├── border-width.json
│   ├── breakpoint.json
│   ├── height.json
│   ├── layout.json
│   └── icon-size.json
├── core/
│   ├── color/
│   │   ├── colors-brand.json    # Brand colors (primary, secondary, accent) — with dark/hc modes
│   │   ├── colors-neutral.json  # Neutral colors (background, surface, border, text) — with modes
│   │   ├── colors-feedback.json # Feedback colors (success, error, warning, info) — with modes
│   │   └── colors-alpha.json    # Transparent black and white
│   ├── typography/
│   │   └── body.json, heading.json, button.json, ...  # Typography role tokens
│   └── layout/
│       └── container.json, grid.json, ...             # Layout structural tokens
├── semantic/
│   ├── ui/
│   │   ├── spacing.json         # spacing.tight, .compact, .snug, .default, .comfortable, .spacious
│   │   ├── border-radius.json   # border-radius.small, .default, .medium, .large, .full
│   │   ├── shadow.json
│   │   ├── height.json
│   │   └── ...
│   ├── interactive/
│   │   ├── background.json      # Backgrounds for states (hover, active, disabled)
│   │   ├── border.json
│   │   ├── text.json
│   │   └── ...
│   ├── typography/
│   ├── elevation/
│   ├── effect/
│   └── layout/
└── component/
    ├── button.json
    ├── card.json
    ├── input.json
    ├── badge.json
    ├── modal.json
    └── ...
```

---

## Token Schemas by Layer

### Layer 1 — Primitives (Immutable Constants)

Primitives are raw constants. They **never change** by mode or theme. No `modes` object allowed.

**Required fields:** `$value`, `$type`, `$description`
**Optional `$extensions.lufa`:** `category`, `useCase`
**Forbidden fields:** `level`, `themeable`, `themeLevel`, `modeAware`, `modes`

```json
// tokens/src/primitives/color.json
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

```json
// tokens/src/primitives/spacing.json
{
  "primitive": {
    "spacing": {
      "16": {
        "$value": "16px",
        "$type": "dimension",
        "$description": "Base spacing - standard component gaps",
        "$extensions": {
          "lufa": {
            "category": "spacing",
            "useCase": "section margins, component spacing"
          }
        }
      }
    }
  }
}
```

> Level is **inferred from the path** (`primitive.*` → primitive). No explicit `level` needed.

---

### Layer 2 — Core (Mode-Aware Semantic Foundations)

Core tokens are the bridge between raw primitives and UI semantics. They define **how values change between light mode, dark mode, and high-contrast mode**.

**Purpose:** Brand identity, neutral surfaces, semantic status colors, typography roles.
**References:** `primitive.*` tokens, or other `core.*` tokens.
**Mode convention:** `$value` = light mode (implicit). Only `dark` and `high-contrast` are listed in `modes`.

**Required fields:** `$value` (light mode), `$type`, `$description`
**Optional `$extensions.lufa`:** `category`, `role`, `useCase`, `a11y`, `modes`, `themeable` with `themeLevel`
**Forbidden fields:** `level`, `modeAware`, `modes.light`

```json
// tokens/src/core/color/colors-brand.json
{
  "core": {
    "color": {
      "brand": {
        "primary": {
          "default": {
            "$value": "{primitive.color.blue.600}",
            "$type": "color",
            "$description": "Primary brand color used for main actions, links, and focus states. Represents trust and reliability.",
            "$extensions": {
              "lufa": {
                "category": "brand",
                "role": "action",
                "useCase": "Primary buttons, links, focus indicators, active navigation items",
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

> **Implicit light convention:** `$value` is the light mode value. `modes.light` does NOT exist — it would be a duplicate. Only `dark` and `high-contrast` go in `modes`, and `dark` is required. The high-contrast values follow the amendment of ADR-003: accents such as `blue.300` on a black page, not the pure `hc.blue`.

Core tokens that are **not color-based** (e.g. typography, layout) typically have **no `modes` object** since font sizes and spacing don't change by mode:

```json
// tokens/src/core/typography/body.json
{
  "core": {
    "typography": {
      "body": {
        "font-size": {
          "default": {
            "$value": "{primitive.typography.font-size.base}",
            "$type": "dimension",
            "$description": "Default body text size (16px)",
            "$extensions": {
              "lufa": {
                "category": "typography",
                "useCase": "Body text, paragraphs, default UI text",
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
```

---

### Layer 3 — Semantic (Intent-Based UI Tokens)

Semantic tokens map design intent to core values. They use **intent-based names** like `spacing.default`, `border-radius.small`, `interactive.background.hover`.

**References:** `core.*` or other `semantic.*` tokens, or `primitive.*` for the values that are not colors, like spacing and radius (ADR-014). A color always goes through `core.*`.
**Modes:** Rarely defined directly — they inherit mode-awareness automatically via CSS variable references to `core.*` tokens.

**Required fields:** `$value`, `$type`, `$description`
**Optional `$extensions.lufa`:** `category`, `subcategory`, `useCase`, `modes`, `themeable` with `themeLevel`
**Forbidden fields:** `level`, `modeAware`

```json
// tokens/src/semantic/ui/spacing.json
{
  "semantic": {
    "ui": {
      "spacing": {
        "default": {
          "$value": "{primitive.spacing.16}",
          "$type": "dimension",
          "$description": "Default spacing for standard layouts (most common)",
          "$extensions": {
            "lufa": {
              "category": "ui",
              "subcategory": "spacing",
              "useCase": "Standard button padding, card padding, form field spacing, list item gaps",
              "themeable": true,
              "themeLevel": "advanced"
            }
          }
        }
      }
    }
  }
}
```

```json
// tokens/src/semantic/interactive/background.json
{
  "semantic": {
    "interactive": {
      "background": {
        "hover": {
          "$value": "{core.color.neutral.surface.hover}",
          "$type": "color",
          "$description": "Background color when hovering over interactive elements - provides visual feedback",
          "$extensions": {
            "lufa": {
              "category": "interactive",
              "useCase": "Hover state for buttons, inputs, cards, list items",
              "themeable": true,
              "themeLevel": "extended"
            }
          }
        }
      }
    }
  }
}
```

When a semantic token needs **explicit mode overrides** (different from the referenced core value):

```json
// tokens/src/semantic/ui/context.json
{
  "semantic": {
    "ui": {
      "overlay": {
        "backdrop": {
          "$value": "{core.color.alpha.black.50}",
          "$type": "color",
          "$description": "Semi-transparent backdrop for modals, dialogs, and drawers",
          "$extensions": {
            "lufa": {
              "category": "ui",
              "subcategory": "overlay",
              "useCase": "Modal backdrops, dialog overlays, drawer backgrounds",
              "modes": {
                "dark": "{core.color.alpha.black.80}",
                "high-contrast": "{core.color.alpha.black.90}"
              },
              "themeable": true,
              "themeLevel": "extended"
            }
          }
        }
      }
    }
  }
}
```

---

### Layer 4 — Component (Component-Specific Tokens)

Component tokens are scoped to a specific UI component. They provide fine-grained control for individual components.

**References:** `semantic.*` tokens, or other `component.*` tokens. NEVER `primitive.*` or `core.*` directly.
**Modes:** Never defined here — always inherited via semantic/core references.

**Required fields:** `$value`, `$type`, `$description`
**Optional `$extensions.lufa`:** `category`, `useCase`, `themeable` with `themeLevel`
**Forbidden fields:** `level`, `modeAware`, `modes`

```json
// tokens/src/component/card.json
{
  "component": {
    "card": {
      "padding": {
        "sm": {
          "$value": "{semantic.ui.spacing.default}",
          "$type": "dimension",
          "$description": "Small card padding for compact layouts",
          "$extensions": {
            "lufa": {
              "category": "card",
              "useCase": "Compact cards, dense grids, mobile views",
              "themeable": true,
              "themeLevel": "advanced"
            }
          }
        }
      },
      "border-radius": {
        "sm": {
          "$value": "{semantic.ui.border-radius.small}",
          "$type": "dimension",
          "$description": "Small border radius for subtle rounding",
          "$extensions": {
            "lufa": {
              "category": "card",
              "useCase": "Compact cards, list items",
              "themeable": true,
              "themeLevel": "advanced"
            }
          }
        }
      }
    }
  }
}
```

---

## Key Rules

### 1. Naming Conventions

- Use **kebab-case** for all keys.
- **Primitives**: Scale-based or abstract names (`color.blue.600`, `spacing.16`, `radius.scale.lg`).
- **Core**: Role-based names (`color.brand.primary.default`, `color.neutral.surface.hover`, `color.neutral.text.primary`).
- **Semantic**: Intent-based names (`ui.spacing.default`, `interactive.background.hover`).
- **Component**: Component-scoped names (`card.padding.md`, `input.height.md`).

### 2. Value Referencing (strict hierarchy)

```
primitive → core → semantic → component
```

- **NEVER** hardcode a hex color in `core`, `semantic`, or `component` tokens. Use a reference for the other values too, except when no token has the value.
- A token may reference another token of its own level, except a primitive.
- **NEVER** reference `primitive.color.*` in `semantic` tokens. The other primitives are allowed there (ADR-014).
- **NEVER** reference `primitive.*` directly in `component` tokens.
- **NEVER** reference `core.*` directly in `component` tokens — use `semantic.*` as the intermediary.

### 3. Mode-Awareness Convention

- `$value` is **always the light mode value** (implicit light convention).
- Only `dark` and `high-contrast` are listed in `modes`.
- **Do not add `modes.light`** — it would duplicate `$value`.
- If a token does NOT have a `modes` object → it's the same in all modes.
- Mode-awareness is inferred from the presence of `modes`, not from a flag.

### 4. Metadata ($extensions.lufa)

| Field         | Where                   | Notes                                                                                      |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------ |
| `category`    | All layers              | Grouping label (e.g. `"color"`, `"button"`, `"spacing"`)                                   |
| `useCase`     | Optional                | Human-readable description of when to use this token                                       |
| `role`        | Core only               | Semantic role (e.g. `"action"`, `"content"`, `"text-on-brand"`)                            |
| `subcategory` | Semantic only           | Optional sub-grouping (e.g. `"spacing"`, `"radius"`)                                       |
| `a11y`        | Core/Semantic           | Accessibility note (contrast requirements, WCAG level)                                     |
| `modes`       | Core/Semantic           | Only `dark` and `high-contrast` keys. Never `light`.                                       |
| `themeable`   | Core/Semantic/Component | `true` if a brand theme can change the value                                               |
| `themeLevel`  | Core/Semantic/Component | `starter`, `extended` or `advanced`. Required with `themeable: true`, forbidden without it |

**Deprecated / forbidden fields (from old ADR-011 schema):**

- ❌ `level` — inferred from path, never write it
- ❌ `modeAware` — inferred from `modes` presence, never write it
- ❌ `modes.light` — duplicate of `$value`, never write it
- ❌ `themable` (typo) — use `themeable` if needed

### 5. Composite Tokens

For composite values (like padding shorthand), use space-separated references:

```json
"$value": "{semantic.ui.spacing.compact} {semantic.ui.spacing.default}"
```

---

## What Changed vs. Old ADR-011 Schema

The old documentation described a verbose schema. ADR-013 simplified it:

| Old (ADR-011)                                | New (ADR-013)                | Reason                                        |
| -------------------------------------------- | ---------------------------- | --------------------------------------------- |
| `"level": "primitive"`                       | ❌ Removed                   | Inferred from path (`primitive.*`)            |
| `"themeable": false` on primitives           | ❌ Removed                   | Primitives are always immutable by convention |
| `"modeAware": true`                          | ❌ Removed                   | Inferred from `modes` presence                |
| `"modes": { "light": "...", "dark": "..." }` | `"modes": { "dark": "..." }` | `light` = `$value` (implicit)                 |
| File `primitives/palette.json`               | `primitives/color.json`      | Real file name                                |
| File `primitives/scale.json`                 | `primitives/spacing.json`    | Real file name                                |

---

## Checklist for Validation

Before saving a token file, verify:

- [ ] Is `$value` a `{reference}` for `core/`, `semantic/`, and `component/` tokens, when a token has this value?
- [ ] Is `$type` correctly set per the W3C Design Tokens format?
- [ ] Is `$description` clear and useful?
- [ ] Does the token reference the correct layer? (`component` → `semantic`, `semantic` → `core` or a primitive that is not a color, `core` → `primitive`)
- [ ] If there's a `modes` object, does it only contain `dark` and/or `high-contrast` (never `light`)?
- [ ] Are deprecated fields absent? (`level`, `modeAware`, `themable`, `modes.light`)
- [ ] Does each `themeable: true` have a `themeLevel`?
- [ ] Does `pnpm ds:tokens:validate:tokens` pass without a warning?
