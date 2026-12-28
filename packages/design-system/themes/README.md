[← Back to Design System Overview](https://github.com/grasdouble/lufa-design-system/tree/main/packages/design-system)

# @grasdouble/lufa_design-system-themes

[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](./LICENSE.md)

Pre-built theme variants for the Lufa Design System. Each theme provides a full color palette override (Neutral, Brand, Semantic tokens) for light, dark, and high-contrast modes.

---

## Installation

The package is on GitHub Packages and needs the `@grasdouble` registry and a token. See the [installation guide](../docusaurus/docs/getting-started/installation.md).

```bash
pnpm add @grasdouble/lufa_design-system-themes
```

---

## Usage

### 1. Import a theme

```css
/* Core tokens are required first */
@import '@grasdouble/lufa_design-system-tokens/tokens.css';

/* Then import a theme */
@import '@grasdouble/lufa_design-system-themes/ocean.css';
```

### 2. Apply the theme

Set `data-theme` on an element. Without `data-mode`, the light tokens apply, because `[data-theme]` matches the light selectors. Add `data-mode="dark"` or `data-mode="high-contrast"` to select those modes, which match `[data-theme][data-mode='…']`. A `data-mode` attribute without `data-theme` applies no tokens.

```html
<!-- Ocean theme, dark mode -->
<html data-theme="ocean" data-mode="dark">
  <!-- Scoped to a section -->
  <section data-theme="matrix" data-mode="dark"></section>
</html>
```

---

## Available Themes

Each theme provides adaptive color and component overrides for light, dark, and high-contrast modes.

| Theme            | Personality                  | Key Colors                             |
| :--------------- | :--------------------------- | :------------------------------------- |
| **Ocean** 🌊     | Smooth, flowing, marine      | Cyan 600, Teal 500, Deep Blue          |
| **Forest** 🌲    | Organic, grounded, natural   | Emerald 600, Green 600, Dark Forest    |
| **Matrix** 💾    | Digital, cyber, cinematic    | Neon Green, Mid-tone Green, Deep Black |
| **Cyberpunk** 🎆 | Futuristic, neon, night-city | Fuchsia, Electric Cyan, Purple         |
| **Sunset** 🌅    | Warm, elegant, calm          | Orange 600, Rose 500, Amber            |
| **Nordic** ❄️    | Minimalist, arctic, clean    | Sky 500, Slate Blue, Ice White         |
| **Volcano** 🌋   | Powerful, intense, high-heat | Red 600, Orange 600, Charcoal          |
| **Coffee** ☕    | Retro, vintage, nostalgic    | Amber 900, Yellow 800, Parchment       |
| **Steampunk** ⚙️ | Industrial, vintage, brass   | Amber, Brown, Brass tones              |
| **Volt** ⚡      | Industrial, high-visibility  | Lime 400, Pure Black, Steel Gray       |

---

## Architecture

Themes override adaptive tokens across several levels. Unlike single-color themes, Lufa themes change:

- **Brand Tokens** — Primary and Secondary colors
- **Neutral Tokens** — Backgrounds, surfaces, borders, text
- **Semantic Tokens** — Success, Error, Warning, Info states
- **Component Tokens** — Interactive state contrast where a theme needs a targeted override
- **Structural Tokens** — Shape, motion, shadows, and background patterns. Set them once under `[data-theme='name']`: they apply in every mode

Some themes also customize glow effects. High-contrast modes disable glow where it could reduce legibility.

### React hook (with persistence)

`useTheme` from `@grasdouble/lufa_design-system` stores the theme and mode, writes `data-theme` and `data-mode` on `<html>`, and resolves `auto` from the system preference. Keep `data-theme` in your markup and do not set `data-mode` there: an existing `data-mode` is treated as an explicit mode, so `auto` stops following the system.

```html
<html lang="en" data-theme=""></html>
```

```tsx
import { useTheme } from '@grasdouble/lufa_design-system';

export function ModeToggle() {
  const { mode, effectiveMode, setMode } = useTheme({ defaultMode: 'auto' });

  return (
    <button type="button" onClick={() => setMode(effectiveMode === 'dark' ? 'light' : 'dark')}>
      Mode: {mode} (showing {effectiveMode})
    </button>
  );
}
```

### Prevent FOUC (flash of wrong theme)

Put this inline script in `<head>` before the stylesheets. It reads the keys that `useTheme` writes (`lufa-theme-name` and `lufa-theme-mode` by default; change them if you pass a custom `storageKey`), and applies them before first paint. It sets `data-mode` only for an explicit `light`, `dark`, or `high-contrast` value, because the controller treats any existing `data-mode` as explicit, which would stop a stored `auto` from following the system.

```html
<script>
  (function () {
    var root = document.documentElement;
    try {
      var theme = localStorage.getItem('lufa-theme-name');
      var mode = localStorage.getItem('lufa-theme-mode');
      if (theme) root.setAttribute('data-theme', theme === 'default' ? '' : theme);
      if (mode === 'light' || mode === 'dark' || mode === 'high-contrast') root.setAttribute('data-mode', mode);
    } catch (e) {
      // Storage can be denied; the data-theme in the static markup still applies.
    }
  })();
</script>
```

### Server rendering

The `useTheme` server snapshot uses `defaultTheme` and `defaultMode`, so the server markup is stable and the client updates the `<html>` attributes after hydration. A scoped section is not controlled by `useTheme`, which manages only `<html>`. Set both attributes on it yourself:

```tsx
export function MatrixPanel({ children }: { children: React.ReactNode }) {
  return (
    <section data-theme="matrix" data-mode="dark">
      {children}
    </section>
  );
}
```

---

## Development

### Build

```bash
pnpm build
```

### Validate

```bash
pnpm test                     # Validate package metadata, docs, and audited overrides
pnpm validate:theme:all       # Validate all theme CSS
pnpm validate:token-usage     # Validate token usage
pnpm lint
pnpm typecheck
```

### Add a new theme

1. Copy the closest existing file in `src/` to `src/your-theme.css`
2. Fill in all token values for all 3 modes (light, dark, high-contrast)
3. Add to the `themes` array in `scripts/copy-themes.ts`
4. Export in `package.json`
5. Run `pnpm test`, `pnpm build`, and `pnpm validate:theme:all`

---

## Package Contents

Each documented `@grasdouble/lufa_design-system-themes/<theme>.css` subpath is an explicit package export backed by a file in `dist/`. The published package also includes this README, the changelog, the MIT license, and an exported `package.json`. There is intentionally no root CSS export: consumers keep importing only the theme they use.

---

## Documentation

| File                                                                                                                                 | Description                |
| :----------------------------------------------------------------------------------------------------------------------------------- | :------------------------- |
| [Token Architecture](https://github.com/grasdouble/lufa-design-system/blob/main/packages/design-system/tokens/_docs/ARCHITECTURE.md) | How the token system works |
