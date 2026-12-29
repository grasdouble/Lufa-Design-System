# Validation Checks

Running `lufa-ds-cli theme-validate <theme-file>` performs three checks. Each can
also be run in isolation.

## Completeness

Loads the published token metadata and requires every themeable token up to the
selected cumulative level (`starter`, `extended`, or `advanced`) available in
each of `light`, `dark`, and `high-contrast`. Shared `[data-theme]`
declarations apply to every mode. Scope mode-specific tokens with
`[data-mode='…']`; media-query conditions are not interpreted as theme modes.
The default level is `starter`.

```text
✓ Completeness (starter) — all 44 required tokens present
✗ [dark] Missing required starter token: --lufa-core-color-brand-primary-default
```

## Format

Validates that every token value uses an accepted CSS format.

**Accepted formats:**

- Colors: `#RGB`, `#RRGGBB`, `#RRGGBBAA`, `rgb()`, `rgba()`, `hsl()`, `hsla()`
- Dimensions: `px`, `rem`, `em`, `%`, `vh`, `vw`, `vmin`, `vmax`
- Durations: `ms`, `s`
- References: `var(--lufa-*)`

```
✓ Format — all token values are valid
✗ --lufa-core-color-brand-primary-default (line 12): Invalid format — expected hex or var()
```

## A11y (WCAG AA, AAA text in high-contrast)

Validates color contrast ratios across every mode defined in the theme
(`light`, `dark`, `high-contrast`). Color pairs are derived entirely from
token metadata — no hardcoded lists.

**Standards:**

- Text: minimum **4.5:1** (AA), and **7:1** (AAA) in `high-contrast` mode
- Labels on filled controls, in default, hover, and active states: minimum **4.5:1** in every mode
- UI components, control borders, and focus rings: minimum **3:1**
- Decorative borders and dividers (cards, badges, dividers) are exempt and not checked

**Token metadata** (`$extensions.lufa` in the token sources) defines the pairs:

- `contrastWith` — backgrounds checked in every mode
- `contrastWithByMode` — extra backgrounds checked in one mode, for example the wider set of
  surfaces required in `high-contrast`
- `contrastType` — `text` (default), `control-text`, `ui`, or `decorative`

A `-text` or `-border` token without these annotations is checked against the `-background`
token of the same name.

CSS is parsed with PostCSS, including declarations nested in at-rules. The DS
base tokens (`tokens.css`) are loaded first; shared theme declarations,
mode-specific overrides, cascade-layer order, and `!important` priority are
then applied per mode. All `var()` chains (including whitespace and fallbacks)
are resolved before the contrast ratio is calculated.

```
  A11y (WCAG AA, AAA text in high-contrast):
  ⚠ [light] 99 checks passed, 3 skipped
      --lufa-component-button-text on --lufa-component-button-background — skipped: unsupported contrast colors: "#fff" on "transparent"
  ✗ [dark] 1 violation(s), 0 unresolved check(s)
      --lufa-semantic-ui-text-primary on --lufa-semantic-ui-background-page — 3.1:1 (needs 4.5:1 WCAG AA Text)
  ✓ [high-contrast] 102 checks passed
```

Every skipped pair includes its reason, such as a missing token, an unresolved
`var()` chain, or an unsupported/translucent background whose final rendered
color depends on page context. Skips are reported as warnings and do not change
the validation exit code; actual WCAG violations still exit with code `1`.

## Warnings

Warnings are printed but do not change the exit code.

- **Override with no effect**: printed by the completeness check (full run and `--completeness`). A theme declaration in `light`, `dark`, or `high-contrast` that the default theme sets for the same mode is reported with its line:

  ```text
  ⚠ [dark] --lufa-semantic-ui-text-primary (line 14) has no effect: the default theme sets it for this mode
  ```

- **Faint disabled text**: printed by the A11y check. Disabled text pairs (`--lufa-semantic-interactive-text-disabled` on its background, and `--lufa-component-input-text-disabled` on `--lufa-component-input-background-disabled`) are reported when they fall below 3:1 in `light` and `dark`, or 4.5:1 in `high-contrast`:

  ```text
  ⚠ --lufa-component-input-text-disabled on --lufa-component-input-background-disabled — 2.4:1 (disabled text is hard to read under 3:1)
  ```
