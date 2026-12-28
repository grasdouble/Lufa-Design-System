---
"@grasdouble/lufa_design-system-cli": minor
"@grasdouble/lufa_design-system-themes": patch
---

fix: correct contrast in the bundled themes, and check high-contrast text against WCAG AAA

A theme that passed `theme-validate --a11y` before can now fail. Run it in CI and fix the colour pair it reports.

**CLI**

- `theme-validate --a11y` requires 7:1 for text in high-contrast mode (AAA), 4.5:1 for labels on filled controls (AA), and 3:1 for non-text UI
- Failure lines name the level (`WCAG AA` or `WCAG AAA`) and the kind (`Text` or `UI`)
- `theme-validate` warns about a declaration that has no effect because the default theme sets the same token for that mode
- `theme-validate --a11y` warns when disabled text is below 3:1 (4.5:1 in high contrast). A theme made from `theme-template` before this change gets this warning until it takes the new disabled-text values

**Themes**

- Warning, error, success, brand and accent colours are adjusted in coffee, cyberpunk, forest, matrix, nordic, ocean, steampunk, sunset, volcano and volt
- All ten themes set `--lufa-core-color-neutral-border-control-default` and `-hover`, aliased to each theme's neutral border tokens
- All ten themes look different in light mode: radius, shadows, motion and fonts from the theme now apply there too (they were only applied in dark and high contrast). Re-check them visually
- Pressed-state colours are added where a theme needed them: matrix (dark and high contrast), cyberpunk (dark), and cyberpunk, volcano and volt (high contrast)
- Disabled text reaches 3:1 in light and dark, and 4.5:1 in high contrast, in all ten themes
