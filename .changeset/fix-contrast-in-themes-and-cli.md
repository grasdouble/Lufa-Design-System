---
"@grasdouble/lufa_design-system-cli": minor
"@grasdouble/lufa_design-system-themes": patch
---

fix: correct contrast in the bundled themes, and check high-contrast text against WCAG AAA

A theme that passed `theme-validate --a11y` before can now fail. Run it in CI and fix the colour pair it reports.

**CLI**

- `theme-validate --a11y` requires 7:1 for text in high-contrast mode (AAA), 4.5:1 for labels on filled controls (AA), and 3:1 for non-text UI
- Failure lines name the level (`WCAG AA` or `WCAG AAA`) and the kind (`Text` or `UI`)

**Themes**

- Warning, error, success, brand and accent colours are adjusted in coffee, cyberpunk, forest, matrix, nordic, ocean, steampunk, sunset, volcano and volt
- All ten themes set `--lufa-core-color-neutral-border-control-default` and `-hover`, aliased to each theme's neutral border tokens
