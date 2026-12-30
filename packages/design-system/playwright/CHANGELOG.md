# @grasdouble/lufa_design-system-playwright

## 1.3.15

### Patch Changes

- b8296ec: chore: run the component tests in one CI job for each browser, and merge their reports

## 1.3.14

### Patch Changes

- 84d95a7: docs: describe the pull request comment of the component tests. It counts the results of every browser project, and says when the tests did not run
- a760bcf: feat: add form controls (`Textarea`, `Select`, `Checkbox`, `Switch`, `RadioGroup`, `Radio`), overlays (`Modal`, `Tooltip`, `Popover`, `DropdownMenu`), feedback (`Spinner`, `Toaster`), navigation (`Breadcrumb`, `Pagination`, `Tabs`), content (`Table`), `IconButton` and `useFormFieldControl`, and fix behaviour and rendering across components

  **Added**

  - `useFormFieldControl`, with its types, connects any native control (`select`, `textarea`, or your own) to `FormField`
  - `Textarea`: a native `textarea` with `size`, `error`, `rows`, `resize`, and `autoGrow`. Its label, description, and error message come from `FormField`
  - `Select`: a native single-choice `select` with `size`, `error`, and `placeholder` (an empty first option). Its label, description, and error message come from `FormField`
  - `Checkbox`: a native checkbox with its own `label`, `description`, and `errorMessage`, and a mixed state with `indeterminate`
  - `Switch`: a native checkbox with the `switch` role, for an on/off setting, with its own `label`, `description`, and `errorMessage`
  - `RadioGroup` and `Radio`: a native radio group with its own `label`, `description`, and `errorMessage`, and its options. A `Radio` outside a `RadioGroup` throws an error
  - Naming: the types require exactly one of `label`, `aria-label`, or `aria-labelledby` on `Checkbox`, `Switch`, and `Radio`, and a `label` on `RadioGroup`. `Textarea` and `Select` need a name from `FormField`, `Label`, or `aria-label`
  - `Spinner`: a turning icon with `size`, and either a `label` (a status region) or `decorative`
  - `IconButton`: a square, icon-only button built on `Button`, with a required `label` as its accessible name
  - `Modal`: a dialog on the native `dialog` element, opened by a `trigger` or controlled with `open`. `role="alertdialog"` requires a `description`. `onOpenChange(open, reason)` reports the reason for each request to open or close
  - `Toaster` and `createToastStore()`: short messages shown from any module, with an optional `action`. An `error` toast stays until it is dismissed
  - `Tooltip`: a short plain-text `children` on a focusable `trigger`, with `purpose` (`description` or `label`), `placement`, and controlled or uncontrolled opening
  - `Popover`: non-modal content opened by a `trigger`, with a required `aria-label` or `aria-labelledby`, `placement`, `align`, and controlled or uncontrolled opening
  - `DropdownMenu`, `DropdownMenuItem`, `DropdownMenuGroup`, and `DropdownMenuSeparator`: a menu of actions named by its trigger, with keyboard navigation, `variant="danger"`, `disabled`, `onSelect`, and `as="a"` links
  - `IconButton`: a `tooltip` prop shows the `label` as visible text, off by default
  - `Breadcrumb` and `BreadcrumbItem`: the path to the current page, as links, with `as` for a router link. An item with `current` is a text, unless it has an `href` or an `as`
  - `Pagination`: controlled with `page` and `pageCount`. The pages are buttons with `onPageChange`, or links with `getLinkProps` and `linkAs`. Every label can be translated
  - `Tabs`, `TabList`, `Tab`, and `TabPanel`: panels shown one at a time, controlled or uncontrolled, with an `automatic` or `manual` `activation`. The hidden panels stay mounted and keep their state
  - `Table` and `TableSortHeader`: a native table with a required `caption`. The parent writes the rows and sorts them. A table wider than its place scrolls, also with the keyboard
  - A `cdn` condition in `exports`: a CDN that reads it serves every component in one minified file at the package URL, for a browser without a bundler. On a CDN that serves files by their place in the package, the path is `/dist/bundle.mjs`. The file needs `react`, `react-dom`, `react/jsx-runtime` and `clsx` in the import map, and the `style.css` of the same version. Do not load it together with the main entry
  - `Icon`: the `chevrons-up-down` name
  - Your own icons: `Icon` takes one SVG element as an alternative to `name`, and `iconLeft`, `iconRight` (`Button`) and `icon` (`IconButton`, `DropdownMenuItem`) take an element such as `<Rocket />` as well as a name. It gets the size, the colour and the accessibility rules of a named icon. New types: `IconSource`, `CustomIconProps`
  - `Stack`, `Flex` and `Cluster` take the same words for `align` and `justify`: `start`, `center`, `end`, `stretch`, `baseline`, `space-between`, `space-around` and `space-evenly`. New types: `LayoutAlign`, `LayoutJustify`
  - `DotNav`: `aria-label` is a documented prop, and wins over `ariaLabel`
  - Smaller apps: a bundler keeps only the components you import. An app with only `Button` downloads about 5 KB of JavaScript (gzipped, without React) instead of 21 KB. The package is now one file per module: without a bundler, load the single file described above. **If you load the package from a CDN that serves only its entry, first update that CDN to read the `cdn` condition.** The URL stays the same, but without this update the files that the entry now imports are not found, and nothing renders
  - React Server Components: every component can be written in a server component, for instance in Next.js. The ones with a state, a context or an event handler have `'use client'`; `Box`, `Text`, `Badge`, `Link` and the other layout and text components stay on the server, as do functions such as `getContrastRatio`. With `next build --webpack`, add the package to `optimizePackageImports`

  **Visual changes to check**

  - Themes: with `data-mode="light"`, a theme's radius, shadow, motion and font overrides used to be ignored; they now apply. Check your custom themes in light mode. Load the tokens before the theme
  - Input: matches Textarea and Select. The border changes colour on hover, is dashed when read-only, and has a second inner line when invalid, so colour is not the only sign. Sizes and props do not change
  - Disabled text in Input is readable: `--lufa-component-input-text-disabled` now points to the tertiary text colour, and also controls Textarea and Select
  - Icon: the glyph now fills its size. `lg` draws at 32px and `xl` at 40px; both used to draw at 24px. Inline icons sit on the text baseline at every size, as `md` already did
  - Container: padding is part of the width. A container no longer overflows its parent, and each `size` is narrower by its inline padding (32px by default)
  - Divider: `spacing` applies above and below a horizontal line, or at the inline start and end of a vertical one, instead of on all four sides. Lines now align with their parent and no longer overflow it

  **Removed**

  - The generated CSS classes `lufa-show-*`, `lufa-hide-from-*`, and `lufa-*-override`. Use the `show`, `hide`, `showFrom`, and `hideFrom` props; the only visibility classes are now `lufa-hide` and `lufa-hide-at-<range>`
  - The unused `@headlessui/react` and `@heroicons/react` dependencies. The public API does not change and the install is smaller
  - The published JavaScript no longer contains JSDoc comments. The documentation stays in the `.d.ts` types
  - The `lucide-react` dependency: the icons are already in the bundle, so installs are smaller. Add it to your app if you import it yourself. Its licence is in `dist/THIRD-PARTY-LICENSES.md`
  - The `.d.ts.map` files, which pointed to sources that are not published

  **Deprecated**

  These still work, and go away in the next major version:

  - `DotNav`: `ariaLabel`. Use `aria-label`
  - `Cluster`: `flex-start` and `flex-end` for `align` and `justify`. Use `start` and `end`
  - `Flex`: `between`, `around` and `evenly` for `justify`. Use `space-between`, `space-around` and `space-evenly`

  **Browser support**

  - Responsive visibility uses media query range syntax, which requires Chrome 104, Firefox 63, or Safari 16.4
  - `Modal` uses the native `dialog` element. `Toaster` uses the Popover API, from Safari 17, and a fixed position before that. Both work from Safari 16.4
  - `Tooltip`, `Popover` and `DropdownMenu` use the Popover API, from Safari 17. Below it, a transformed or clipping parent can move or cut them; they work from Safari 16.4
  - The chevrons of `Breadcrumb` and `Pagination` follow the text direction with `:dir()`, from Chrome 120, Firefox 49, and Safari 16.4. Below, they are not mirrored in right-to-left text

  **Fixed**

  - Types: they resolve with `moduleResolution` `node16` and `nodenext`; every export used to be reported as missing
  - Types: `import '@grasdouble/lufa_design-system/style.css'` no longer fails with TypeScript 6 and later
  - Responsive visibility: `Flex`, `Grid`, `Stack`, and `Center` keep their own display when shown, combined props all apply, and fractional viewport widths are covered
  - AspectRatio: custom ratios no longer collapse to zero height
  - Button: a disabled or loading button rendered as a link or a custom component can no longer be activated or focused. An explicit `type` reaches custom components
  - Button and Input: look disabled inside `<fieldset disabled>`
  - Button: with reduced motion, transitions and the loading animation stop. Other transitions only cover the properties that change
  - Link: an explicit `target` and `rel` reach custom components, which no longer receive a default `target="_self"`
  - Portal: no hydration error after server rendering
  - FormField: the label follows a control that sets its own `id`
  - Input: focus stays visible in forced colors. `--lufa-component-input-focus-outline` is now a transparent outline instead of `none`. With reduced motion, its transition stops
  - DotNav, Divider, and the Badge dot stay visible in forced colors
  - Accordion: the indicator follows the text direction, and the summary shows the shared focus ring
  - Badge: the tighter padding of `dot` follows the text direction
  - useScrollSpy: after a scroll during the animation, `activeId` follows the section the user reaches; sections mounted late or removed are picked up; with reduced motion the lock lasts 50 ms instead of the full animation time
  - Text: the default `align` follows the writing direction, so the change is visible only in right-to-left text; `align="left"` keeps the old behaviour
  - Button (solid) and Alert: a visible edge in forced colors
  - Every component: the native `hidden` attribute hides it, also when the component or its `display` prop sets a display type
  - Colour helpers: accept three-digit hex; return `NaN` or `false` for colours they cannot read, instead of a false pass; the suggested text colour is the one with the higher contrast

  **Contrast and visibility**

  Light

  - Secondary text is darker: gray.700 (was gray.600)
  - Tertiary text is darker: gray.600 (was gray.500)
  - Warning colour is darker: yellow.750 (was yellow.700)
  - Link: underlined at rest (was a transparent border), thicker on hover and keyboard focus
  - Disabled text token `--lufa-core-color-neutral-text-disabled` is gray.500 (was gray.400)

  Dark

  - Secondary text is lighter: gray.300 (was gray.400)
  - Tertiary text is lighter: gray.400 (was gray.500)
  - Primary and secondary pressed colours are lighter: blue.200 and purple.200 (were blue.600 and purple.500)
  - Error colour is lighter: red.300 (was red.400). Error hover and pressed are lighter: red.200 and red.100 (were red.300 and red.200)
  - Info hover and pressed are lighter: blue.200 and blue.100 (were blue.300 and blue.200)
  - Control borders are lighter: gray.500 default and gray.400 hover (were gray.700 and gray.600). They apply to inputs, neutral outline buttons and DotNav dots
  - Invalid input border is lighter: red.300 (was red.700)
  - Disabled text token `--lufa-core-color-neutral-text-disabled` is gray.500 (was gray.600)

  High contrast

  - Accents are light tints instead of saturated colours: primary blue.300 and primary hover blue.200 (were blue), secondary purple.300 (was purple.600), visited links purple.300 (was purple), error red.300 (was red)
  - Labels on filled buttons are black (were white): primary, secondary, success, error, warning and info
  - Disabled text token `--lufa-core-color-neutral-text-disabled` is gray.400 (was gray.600)

  New tokens

  - `--lufa-core-color-neutral-border-control-default` and `-hover`
  - `--lufa-semantic-interactive-border-error`, used for invalid input borders
  - `--lufa-semantic-typography-font-weight-normal`, `-medium` and `-semibold`
  - `--lufa-semantic-ui-animation-spin-duration`, used for loading spinners (still 1s)
  - Primitives: `--lufa-primitive-color-yellow-750` and `--lufa-primitive-motion-duration-long`

  Custom themes

  - In high contrast, the default on-background labels are black. If a theme sets a dark brand or feedback `default` colour without setting the matching on-background variable, the label is black on a dark fill. Set `--lufa-core-color-brand-primary-on-background`, `--lufa-core-color-brand-secondary-on-background` or `--lufa-core-color-feedback-{success,error,warning,info}-on-background`
  - Themes that override `--lufa-core-color-neutral-border-default` or `-strong` should also set `--lufa-core-color-neutral-border-control-default` and `-hover`. In dark mode the control tokens have their own fixed values, so the neutral override does not reach them
  - `--lufa-semantic-interactive-background-active` follows the neutral pressed surface (`--lufa-core-color-neutral-surface-active`) instead of the primary pressed colour. A theme that sets its own value keeps it
  - `--lufa-semantic-ui-border-radius-small` and `--lufa-component-input-border-radius` need a single length: Checkbox and Textarea cap it, and several values give square corners
  - Run `theme-validate --a11y` to find both cases

- 6955ab7: fix: letter-spacing tokens follow the font size again

  The four letter-spacing tokens that are not zero were published in `rem`, with values so small that they had almost no effect. They now have the documented `em` values, in `tokens.css`, in the JSON files, and in the `style.css` of the components.

  | Token                                                | Before        | Now       |
  | ---------------------------------------------------- | ------------- | --------- |
  | `--lufa-primitive-typography-letter-spacing-tighter` | `-0.0025rem`  | `-0.04em` |
  | `--lufa-primitive-typography-letter-spacing-tight`   | `-0.00125rem` | `-0.02em` |
  | `--lufa-primitive-typography-letter-spacing-wide`    | `0.003125rem` | `0.05em`  |
  | `--lufa-primitive-typography-letter-spacing-wider`   | `0.00625rem`  | `0.1em`   |

  **What changes on your pages**

  - Text that uses one of these tokens, or `--lufa-core-typography-heading-letter-spacing`, is visibly tighter or wider, and its lines can break at another place. Check your headings and uppercase labels
  - The components look the same: none of them uses these tokens
  - If you replaced these tokens with your own values because they had no effect, you can remove your values

## 1.3.13

### Patch Changes

- 51830f8: Dependency updates
- bd23f9f: Dependency updates
- 6ad734c: Dependency updates

## 1.3.12

### Patch Changes

- 4bf0106: Dependency updates
- c0362bb: Dependency updates
- f6ed0b2: Dependency updates
- 673b350: Dependency updates
- 4b60210: Dependency updates
- 901ed1c: Dependency updates
- 31d18f2: Dependency updates
- 12a5ab5: Dependency updates
- ac0af50: chore: support TypeScript 7 alongside the TypeScript 6 API compatibility package

## 1.3.11

### Patch Changes

- 94dcf6f: feat: add mobile-first responsive column counts to Grid and responsive direction to Stack using shared breakpoints.

## 1.3.10

### Patch Changes

- 52ee898: feat: add Accordion and Alert, expose Card token scales, and align Card defaults with flat, medium-radius content cards.

## 1.3.9

### Patch Changes

- c85a315: feat: add theme font families to Text and semantic shadows to Box.

  Expose Text fontFamily (inherit, body, heading, code) and Box shadow (none, small, medium, large, extra-large) through existing tokens. Text now applies the heading font token by default for h1-h6 variants and the body font token otherwise, instead of inheriting the surrounding font. An explicit fontFamily overrides this choice; inherit remains available. Font choices do not change HTML semantics. Omitting Box shadow preserves its existing styling.

  Document the new props, add interactive stories and theme/semantics regression tests, and extend the existing Text, Box, and Card All Variants visual references.

## 1.3.8

### Patch Changes

- 073acd8: fix: remove native button backgrounds, side borders, and padding from Link as="button" while preserving inherited typography, the underline variant, and keyboard focus. Style native disabled buttons without hover feedback and respect reduced motion.

  test: cover inline action styling, Enter/Space activation without form submission, disabled behavior, reduced motion, and native buttons in the existing Link All Variants screenshot. Linux references remain managed by CI.

  docs: document the distinction between navigation and inline actions, and demonstrate native button rendering in Storybook.

## 1.3.7

### Patch Changes

- 3a250db: feat: add small, medium, and large Input sizes backed by existing padding, font-size, and minimum-height tokens. Expose themeable input and label typography, invalid backgrounds, keyboard focus, and FormField spacing and feedback typography while preserving the default appearance.

  test: cover field sizing and theme overrides with component tests, retain existing visual references, and document the new controls in Storybook and the Input guide.

  test: extend the existing Input all-variants overview with small, medium, and large sizes and update its light and dark macOS references; Linux references are managed by CI.

## 1.3.6

### Patch Changes

- 027acc6: Dependency updates
- 9734b22: Dependency updates
- f8d5c08: Dependency updates

## 1.3.5

### Patch Changes

- c2a25d2: Dependency updates
- 4b365b7: Dependency updates

## 1.3.4

### Patch Changes

- 8e0452a: fix: Keep shared themes and the legacy mode adapter usable when browser storage access, reads, or writes fail, with browser regression tests. Also cover the Storybook theme switcher variants.

## 1.3.3

### Patch Changes

- d2f0ca5: feat: improve component API safety, theme state ownership, and accessible form composition

  style: normalize Text source formatting required by the repository formatter

- d2f0ca5: fix: repair design-system documentation, accessible documentation controls, Storybook accessibility checks, and deterministic Playwright visual coverage

  fix: keep Docusaurus-local color aliases outside the reserved Lufa token namespace

- d2f0ca5: chore: harden CI, align pnpm tooling, repair package linting, and resolve audited dependencies

## 1.3.2

### Patch Changes

- c714876: feat: add Link component — polymorphic inline anchor with variants, semantic colors, focus ring, and auto rel for target=\_blank

  refactor: simplify PropCard helper — remove all interaction props (click, hover, highlight); PropCard is now a static display-only component with label and children

- c714876: fix: feedback subtle backgrounds in high-contrast mode now use black (#000000) instead of light pastel colors — ensures WCAG AA contrast ratio (≥4.5:1) for success, danger, warning, and info badge variants in high-contrast mode

  fix: cyberpunk theme — add explicit neutral-surface-active overrides in light (#ff99ff) and high-contrast (#000000) modes to prevent HC-leaked token value causing WCAG AA contrast failures on solid/outline neutral button active states

## 1.3.1

### Patch Changes

- 2be11cf: chore: update dev dependencies (lufa*config*\*, postcss, storybook, vite, tsx, vitest, @types/node, @types/react, style-dictionary, typescript-eslint, lint-staged)

## 1.3.0

### Minor Changes

- ed24f39: feat: add `grow` prop to Box, Flex, and Cluster components

  Box, Flex, and Cluster now support the `grow` prop (already available on Stack since v3.2.0).

  When `grow={true}`, the component fills all available space in its flex parent by applying:
  - `flex: 1 1 auto`
  - `height: 100%`
  - `min-height: 0`
  - `min-width: 0`

  This eliminates the need for consumer-side workarounds when using these primitives inside height-constrained containers (modals, grid cells, Cards).

  ```tsx
  // ✅ Now possible without className workarounds
  <Box grow padding="comfortable">
    {/* scrollable content */}
  </Box>

  <Flex grow direction="column">
    <Header />
    <Box grow style={{ overflowY: 'auto' }}>content</Box>
  </Flex>
  ```

  **Note:** On `Flex`, `grow` is automatically neutralized when `wrap` is active (any value other than `'nowrap'`). Wrapping flex containers cannot reliably fill 100% height, so applying `grow` in that context would produce broken layouts in production. The prop is silently ignored in that combination.

  Closes #27

## 1.2.8

### Patch Changes

- 614143d: feat: add `grow` prop to Stack component

  The `grow` prop allows a Stack to fill all available space in its parent container by applying `flex: 1 1 auto`, `height: 100%`, `min-height: 0`, and `min-width: 0`. Useful when Stack is nested inside height-constrained containers (CSS grid cells, Card, modals). A dev-mode warning is emitted when `grow` and `wrap` are used together, as that combination is unsupported.

## 1.2.7

### Patch Changes

- bcd3010: feat(useScrollSpy): expose `scrollTo()` and accept `onScroll`/`scrollDuration` options

  The hook now returns a `scrollTo(id)` function that animates to the target section, locks the observer during the animation to prevent active-id flickering, and immediately updates `activeId`.

  Two new options are available:
  - `onScroll`: custom scroll handler for non-`window` scroll containers (e.g. an overflow div)
  - `scrollDuration`: duration in ms for the built-in RAF easeInOutCubic animation (default: 650)

## 1.2.6

### Patch Changes

- 152b400: feat(Badge): rename `error` variant to `danger` for consistency with Button

  The `Badge` component's red semantic variant has been renamed from `error` to `danger` to align with the `Button` component's naming convention. This makes the variant API consistent across all components.

  **Breaking change:** Any usage of `<Badge variant="error">` must be updated to `<Badge variant="danger">`.

  Updated:
  - `VariantValue` type union in `Badge.tsx`
  - `.variant-error` CSS class renamed to `.variant-danger` in `Badge.module.css`
  - `badge.utilities.config.cjs` updated with new key name
  - All Storybook stories, Playwright tests, and Docusaurus documentation updated

## 1.2.5

### Patch Changes

- be3adab: fix: add missing field repository in package.json

## 1.2.4

### Patch Changes

- 955d965: chore: use version for some packages since code has been moved from Lufa repo to this one

## 1.2.3

### Patch Changes

- 7c889d3: Upgrade deps
- 5192d9e: fix: upgrade deps
- 50d07a6: fix: upgrade deps
- e9b1f1f: Update deps

## 1.2.2

### Patch Changes

- d90bfed: chore: update dependencies

## 1.2.1

### Patch Changes

- 9f95f14: Update Dependency

## 1.2.0

### Minor Changes

- 3d8eea0: Update component tests to cover new token-based styles and snapshot baselines
  - Updated visual snapshot baselines for all affected components following the token architecture changes: Badge, Button, Text, Box, Bleed, Center, Cluster, Divider, Flex, Grid, Stack, Input, Label
  - Updated spec files for foundation components (Bleed, Box, Center, Cluster, Divider, Flex, Grid, Stack) to reflect new layout token references
  - Updated Button spec to cover new type/variant combinations
  - Updated Text spec for new typography token references
  - Refreshed Linux snapshot baselines (automated)

## 1.1.0

### Minor Changes

- 4f51c98: refactor(design-system): migrate to 5-category structure and eliminate token warnings

  BREAKING CHANGE: Component organization changed from 3-layer to 5-category structure

  ## Component Migration (3-layer → 5-category)

  Migrated 16 components to new semantic categories:
  - **Foundation** (6): Box, Stack, Flex, Grid, Container, Center
  - **Content** (4): Text, Icon, Badge, Divider
  - **Interaction** (3): Button, Input, Label
  - **Composition** (1): Card
  - **Utility** (2): Portal, VisuallyHidden

  **Note**: Public API unchanged - imports from `@grasdouble/lufa_design-system` work as before.

  ## Token System Improvements
  - Created custom `size/rem/fluid` transform for fluid typography
  - Created custom `shadow/css/shorthand-custom` transform
  - Eliminated all 22 transformation warnings (now 0 warnings)
  - Updated style-dictionary config with explicit transform order
  - Fixed value resolution order in CSS and JSON formats

  ## Documentation Updates
  - Updated 17 Storybook story titles to reflect new categories
  - Fixed component count in READMEs (16/16 complete)
  - Updated 15 internal documentation files
  - Replaced deprecated primitives package reference with tokens

  ## Testing Infrastructure
  - Migrated 16 Playwright tests + 28 snapshots
  - Migrated 23 Storybook stories
  - Migrated 16 Docusaurus examples

### Patch Changes

- 03e75af: Fix tokens and their usage
- 18d206b: fix(design-system): token usage corrections and component enhancements

  ## Token System Fixes

  ### Correct Token Usage
  - **Text Component**: Use typography font-weight tokens instead of hardcoded values (400, 500, 600, 700)
  - **Button Component**: Use semantic UI radius tokens instead of primitive radius scale
  - **Input Component**: Use component-specific tokens for all properties (padding, font-size, colors, borders)
  - **Label Component**: Use component-specific tokens for font-size, color, spacing, and line-height
  - **Card Component**: Add proper color token for text color

  ### Removed Deprecated Theme File
  - Removed all `--lufa-token-*` custom properties from `theme.css`
  - Theme-specific overrides now properly use the standard token hierarchy (`--lufa-core-*`, `--lufa-semantic-*`, `--lufa-component-*`)
  - Theme file is now intentionally empty with documentation explaining the new approach

  ## Component Enhancements

  ### New Features
  - **Flex Component**: Added `gap="none"` prop for zero gap spacing
  - **Grid Component**: Added `gap="none"`, `gapX="none"`, and `gapY="none"` props for zero gap spacing
  - **Stack Component**: Fixed `spacing="none"` to use 0 instead of tight spacing

  ### CSS Improvements
  - Improved CSS formatting and readability across components
  - Better use of CSS custom properties
  - Consistent multi-line gradient declarations in Divider component

  ## Visual Regression Tests
  - Added comprehensive Playwright visual snapshots for all components in both light and dark modes
  - Snapshots cover: Badge, Box, Button, Card, Center, Container, Divider, Flex, Grid, Icon, Input, Label, Stack, Text

  ## Type Safety
  - Improved TypeScript types with proper interface formatting
  - Better type consistency across hook definitions

  ## Breaking Changes

  None - All changes maintain backward compatibility

  ## Migration

  No action required - Changes are either internal or additive features

- 4d7849f: feat(design-system): implement ADR-012 Foundation components documentation

  ## New Foundation Components

  Added 3 new foundation layout components with comprehensive documentation, tests, and Storybook stories:
  - **AspectRatio** - Maintains consistent aspect ratios for media and containers (28 tests)
  - **Bleed** - Breaks out of container constraints for full-width content (23 tests)
  - **Cluster** - Wrapping layout for collections with intelligent spacing (67 tests)

  ## Component Reclassification
  - **Divider** moved from Content → Foundation category (maintains backward compatibility)

  ## Documentation
  - Complete MDX documentation for all 3 new components following official template
  - Interactive live demos with LiveDemoSection tabs
  - Updated component overview with 10 Foundation components total

  ## Architecture

  Foundation components now total 10 as per ADR-012:
  1. Box, Stack, Flex, Grid, Container, Center (existing)
  2. Divider (reclassified from Content)
  3. AspectRatio, Cluster, Bleed (new)

  All components include:
  - Full TypeScript support with polymorphic APIs
  - Accessibility compliance (WCAG 2.1 AA)
  - Design token integration
  - Visual regression tests
  - Storybook stories

## 1.0.0

### Major Changes

- 728be92: ### Added

  #### Design Tokens (453 total)
  - **Primitive Tokens (111)**: Foundation tokens including spacing, colors, typography, borders, shadows, and opacity
    - 30+ color primitives with systematic naming
    - 8 spacing values (4px - 64px)
    - 10 font size values (12px - 64px)
    - 6 font weight values (300 - 900)
    - 3 line height values (tight, normal, relaxed)
    - 5 border radius values (2px - 24px + full)
    - 3 border width values (1px - 4px)
    - 6 shadow definitions
    - 10 opacity values (0% - 100%)
  - **Core Tokens (58)**: Intent-based tokens for common UI patterns
    - Text colors (body, subtle, placeholder, disabled, inverse)
    - Background colors (page, canvas, surface, overlay, hover, active)
    - Border colors (default, subtle, strong, focus)
    - State colors (success, error, warning, info - backgrounds and text)
    - Interactive states (hover, active, focus, disabled)
  - **Semantic Tokens (103)**: Context-aware tokens for specific use cases
    - Action colors (primary, secondary, tertiary + states)
    - Feedback colors (success, error, warning, info + variants)
    - Content colors (headings, body, secondary, disabled, inverse)
    - Surface colors (page, canvas, panel, elevated)
    - Interactive colors (interactive-primary, interactive-secondary, link + states)
    - Border styles (default, subtle, strong, error, success, warning, info)
  - **Component Tokens (181)**: Component-specific design decisions
    - Button tokens (solid, outline, ghost variants × 7 semantic colors)
    - Badge tokens (5 variants × 3 sizes)
    - Divider tokens (3 emphasis levels, 2 line styles, 5 spacings)
    - Text tokens (11 variants + sizes)
    - Stack tokens (5 gap sizes + 4 alignment options)
    - Icon tokens (5 sizes + 3 color variants)
    - Input tokens (default, error, focus, disabled states)

  #### React Components (7 total)
  - **Box**: Foundational layout primitive with 119 utility classes
    - Padding/margin props (all, X, Y, top, right, bottom, left)
    - Background colors (15 variants)
    - Border props (radius, width, color)
    - Display props (block, inline-block, flex, inline-flex, grid, none)
    - Polymorphic rendering (div, section, article, header, footer, main, nav, aside)
  - **Stack**: Vertical/horizontal layout with intelligent spacing
    - Gap props (5 sizes: tight to spacious)
    - Alignment props (start, center, end, stretch)
    - Direction props (vertical, horizontal)
    - 22 utility classes
  - **Text**: Typography component with semantic variants
    - 11 variants (display-lg/md/sm, heading-h1/h2/h3/h4, body-lg/md/sm, label)
    - Color props (body, subtle, disabled, inverse, error, success, warning, info)
    - Weight props (normal, medium, semibold, bold)
    - Polymorphic rendering (p, span, h1-h6, label, div)
    - 31 utility classes
  - **Icon**: SVG icon system with 30+ icons
    - 5 sizes (xs: 12px, sm: 16px, md: 20px, lg: 24px, xl: 32px)
    - 3 color variants (current, primary, subtle)
    - Icons: user, settings, home, menu, search, check, x, plus, minus, chevron-_, arrow-_, info, alert-\*, calendar, mail, phone, external-link, download, upload
    - 13 utility classes
  - **Button**: Interactive button with multiple variants
    - 3 types (solid, outline, ghost)
    - 7 semantic variants (primary, secondary, success, danger, warning, info, neutral)
    - 3 sizes (sm, md, lg)
    - 5 radius options (none, sm, base, md, full)
    - States (default, hover, active, focus, disabled, loading)
    - Icon support (iconLeft, iconRight, icon-only)
    - Polymorphic rendering (button, a)
    - 21 utility classes
  - **Badge**: Status indicator with semantic colors
    - 5 variants (default, success, error, warning, info)
    - 3 sizes (sm, md, lg)
    - Dot indicator support
    - Polymorphic rendering (span, div, label)
    - 8 utility classes
  - **Divider**: Horizontal/vertical separator
    - 2 orientations (horizontal, vertical)
    - 3 emphasis levels (subtle, default, bold)
    - 2 line styles (solid, dashed)
    - 5 spacing variants (compact to spacious)
    - Polymorphic rendering (hr, div)
    - 12 utility classes

  #### Testing Infrastructure (657 tests)
  - **Playwright Component Tests**: 599 tests with 100% pass rate
    - Badge: 40 tests (variants, sizes, dot indicator, accessibility, visual regression)
    - Button: 108 tests (types, variants, sizes, states, interactions, accessibility, visual regression)
    - Box: 240+ tests (padding, margin, background, border, display, polymorphism, accessibility)
    - Stack: 45 tests (direction, gap, alignment, wrapping)
    - Text: 95+ tests (variants, colors, weights, polymorphism, accessibility)
    - Icon: 50+ tests (sizes, colors, variants, accessibility, visual regression)
    - Divider: 25 tests (orientations, emphasis, styles, spacing)
    - Visual regression tests in light + dark mode
  - **Accessibility Testing**: axe-core integration
    - WCAG 2.1 AA compliance checks
    - Color contrast validation
    - Semantic HTML verification
    - Keyboard navigation testing

  #### CLI Validation Tool
  - **Component Validation**: Detects hard-coded values, validates props
  - **Token Validation**: Ensures token consistency and DTCG compliance
  - **Performance Budgets**: Monitors bundle size, build time, CSS cascade
  - **WCAG Checks**: Color contrast analysis, accessibility validation
  - **Token Usage Reporting**: Tracks token adoption across components

  #### CI/CD Integration
  - **Component Validation Workflow**: Runs on every PR
    - Code quality checks
    - 657 tests execution
    - ESLint compliance
    - TypeScript type checking
    - Prettier formatting
    - Detailed PR comments with results
  - **Visual Regression Workflow**: Chromium-based screenshot comparison
    - 657 visual tests in light + dark mode
    - Diff image generation
    - Artifact uploads (screenshots, diffs, reports)
    - PR review instructions
  - **Performance Budgets Workflow**: Performance monitoring
    - Bundle size (<200KB target, 145KB actual)
    - Gzipped size (<50KB target, 43KB actual)
    - Build time (<30s target, 18s actual)
    - Test time (<120s target, 95s actual)
    - CSS cascade (<20ms warning, 8ms actual)

  #### Documentation
  - **Architecture Documentation**: Complete system design docs
    - 4-level token architecture explanation
    - Component composition patterns
    - CSS cascade optimization strategy
    - Theme system architecture
  - **Component Documentation**: Comprehensive API docs for all 7 components
    - Props tables with types and descriptions
    - Usage examples
    - Best practices
    - Accessibility guidelines
  - **Storybook Stories**: 54+ interactive stories
    - Component examples
    - Token catalog
    - Theme comparison
    - Usage demonstrations
  - **API Documentation**: Docusaurus-powered docs
    - TypeScript API reference
    - Token documentation
    - Component inventory
    - Migration guides (prepared for future versions)

  #### Themes
  - **9 Pre-built Themes**: Production-ready color schemes
    - Ocean (default)
    - Forest
    - Matrix
    - Cyberpunk
    - Sunset
    - Nordic
    - Volcano
    - Coffee
    - Volt
  - **Dark Mode Support**: All themes work in light + dark mode
  - **Theme Switching**: Runtime theme changes without page reload

  #### Build & Tooling
  - **Vite Build**: Fast, optimized production builds
    - ESM + CJS outputs
    - TypeScript declarations
    - CSS Modules
    - Tree-shaking support
  - **Style Dictionary**: Token transformation pipeline
    - DTCG format compliance
    - Multiple output formats (CSS, JSON)
    - Token validation
    - Size checking
  - **Monorepo Structure**: Organized package architecture
    - `@grasdouble/lufa_design-system`: Main component library
    - `@grasdouble/lufa_design-system-tokens`: Design tokens package
    - `@grasdouble/lufa_design-system-cli`: CLI validation tool
    - `@grasdouble/lufa_design-system-themes`: Theme configurations
    - `@grasdouble/lufa_design-system-storybook`: Interactive documentation
    - `@grasdouble/lufa_design-system-docusaurus`: API documentation
    - `@grasdouble/lufa_design-system-playwright`: Testing infrastructure

  ### Performance Metrics
  - **Bundle Size**: 145KB uncompressed, 43KB gzipped
  - **Build Time**: 18 seconds (all packages)
  - **Test Time**: 95 seconds (599 tests)
  - **CSS Cascade**: 8ms average (excellent performance)
  - **Token Count**: 453 tokens across 4 levels
  - **Component Count**: 7 production-ready components
  - **Test Coverage**: 599 comprehensive tests
  - **Visual Regression**: 657 screenshot comparisons

  ### Developer Experience
  - **TypeScript Support**: Full type safety with exported types
  - **Polymorphic Components**: Type-safe "as" prop for all components
  - **Utility-First CSS**: Generated CSS Modules for optimal performance
  - **Token Autocomplete**: IDE support for all token values
  - **Comprehensive Testing**: High confidence in component behavior
  - **Documentation**: 20,000+ lines of docs and examples
  - **Storybook**: Interactive component playground
  - **CLI Tools**: Automated validation and quality checks

  ### Technical Highlights
  - **4-Level Token Architecture**: Primitive → Core → Semantic → Component
  - **CSS Cascade Optimization**: 8ms cascade time (target: <16ms)
  - **DTCG Compliance**: W3C Design Tokens Community Group format
  - **Accessibility First**: WCAG 2.1 AA compliant
  - **Dark Mode Native**: All components support dark mode
  - **Zero Runtime**: CSS Modules compiled at build time
  - **Tree-Shakeable**: Import only what you need
  - **Framework Agnostic**: React implementation with portable tokens

  ### Project Timeline
  - **Phase 0**: Actions Critiques (foundation planning)
  - **Phase 1**: Primitive Tokens (111 tokens)
  - **Phase 2**: Core Tokens (58 tokens)
  - **Phase 3**: Semantic Tokens (103 tokens)
  - **Phase 4**: Component Tokens (181 tokens)
  - **Phase 5P**: Preparation (6 on-X tokens)
  - **Phase 5A**: React Components (7 components)
  - **Phase 7a**: CLI Validation Tool
  - **Phase 7b**: Storybook TokensCatalog
  - **Phase 7c**: CI/CD Integration
  - **Phase 8**: Production Release (current)

  ### Breaking Changes

  None - this is the first production release.

  ### Deprecations

  None - this is the first production release.

  ### Known Issues
  - Minor visual regression differences (< 0.01%) in some tests due to font rendering variations
  - Storybook bundle size warnings (>500KB) for documentation assets - does not affect production bundle

  ### Migration Guide

  This is the first production release. No migration required.

  ### Installation

  ```bash
  # Using pnpm (recommended)
  pnpm add @grasdouble/lufa_design-system @grasdouble/lufa_design-system-tokens @grasdouble/lufa_design-system-themes

  # Using npm
  npm install @grasdouble/lufa_design-system @grasdouble/lufa_design-system-tokens @grasdouble/lufa_design-system-themes

  # Using yarn
  yarn add @grasdouble/lufa_design-system @grasdouble/lufa_design-system-tokens @grasdouble/lufa_design-system-themes
  ```

  ### Usage Example

  ```tsx
  import { Badge, Button, Stack, Text } from '@grasdouble/lufa_design-system';

  import '@grasdouble/lufa_design-system-themes/dist/ocean.css';

  function App() {
    return (
      <Stack gap="comfortable" align="center">
        <Text variant="heading-h2">Welcome to Lufa Design System</Text>
        <Stack direction="horizontal" gap="compact">
          <Button variant="primary" size="md">
            Get Started
          </Button>
          <Button variant="secondary" size="md" type="outline">
            Learn More
          </Button>
        </Stack>
        <Badge variant="success">v0.11.0</Badge>
      </Stack>
    );
  }
  ```

## 0.2.1

### Patch Changes

- 07b892b: Add typecheck scripts and align docs/test fixtures after stricter TypeScript checks.

## 0.2.0

### Minor Changes

- ea09e6a: ## Summary
  Complete design system rebuild spanning token architecture modernization (Phases 0-4), utilities-based component system (Phase 5A), and CLI tooling (Phase 7A).

  ## Token System (Phases 0-4)

  **DTCG Migration**
  - 440 tokens migrated to Design Tokens Community Group standard with `$extensions.lufa` metadata
  - Added `lufa-` prefix to all CSS variables for namespacing
  - **Breaking**: Removed JS/TS token exports - tokens now CSS-only via variables

  ```css
  /* Before */
  import { spacing } from '@grasdouble/lufa_design-system-tokens';

  /* After */
  .component {
    padding: var(--lufa-spacing-md);
  }
  ```

  **Token Architecture**
  - Phase 1-2: Foundation and semantic layers
  - Phase 3: 78 semantic tokens added
  - Phase 4: Eliminated token collision warnings
  - Added `tokens-metadata.json` for documentation tooling

  ## Component System (Phase 5A)

  **New Utilities Generator**
  - CSS utilities system for consistent component styling
  - Replaces per-component CSS with composable utilities

  **Primitive Components**
  - `Box`: Foundation component with full utilities support
  - `Stack`: Layout component (vertical/horizontal)
  - `Text`: Typography with semantic variants
  - `Icon`: Lucide React integration

  **Display & Form Components**
  - `Badge`: Status indicators with semantic variants
  - `Divider`: Separator with emphasis patterns
  - `Button`: Refactored to two-dimensional architecture (variant × size)

  ## Developer Tools (Phase 7A)

  **CLI Theme Validator**

  ```bash
  pnpm ds:cli validate-theme path/to/theme.css
  ```

  - Format validation (CSS variable syntax)
  - Completeness checking (required tokens present)
  - WCAG contrast validation (AA/AAA)
  - Full Vitest coverage

  ## Documentation & Testing
  - Architecture docs: token architecture, component inventory, development guide
  - Storybook stories for all components with strict pattern compliance
  - Docusaurus API docs with live examples
  - Playwright component tests with visual regression
  - 256 VSCode token snippets

  ## Repository Organization
  - Archived legacy packages (storybook, playwright, docusaurus v1)
  - Consolidated BMAD analysis artifacts
  - Reorganized documentation hierarchy

  ## Breaking Changes
  - Token consumption: CSS variables only, no JS/TS imports
  - Button API: new two-dimensional architecture
  - Package structure: utilities-based approach replaces legacy pattern

  ## Migration

  See `packages/design-system/docusaurus/docs/migration-guide.md`

  ## Stats
  - 174 files added
  - 388 files deleted (legacy archived)
  - 47 files modified

### Patch Changes

- 445737d: # Dependency Updates & Documentation Improvements

  ## CLI Package

  ### Documentation Enhancements
  - **README.md expanded** (+370 lines)
    - Comprehensive validation checks explanation (completeness, contrast, format)
    - Multi-mode theme validation examples (light, dark, high-contrast)
    - CI/CD integration guides (GitHub Actions, pre-commit hooks, NPM scripts)
    - CLI options reference with examples
    - Token role metadata documentation
    - Customization patterns and best practices
  - **Theme template enhanced** (`src/templates/theme-template.css`)
    - Added 3 customization patterns with code examples
    - Added 5 best practices for theme development
    - Added 3 practical examples (brand colors, warm palette, high-contrast)
    - Improved inline documentation for developers

  ### Dependency Updates
  - `chalk`: 5.4.1 → 5.6.2 (terminal color output)
  - `postcss`: 8.5.1 → 8.5.6 (CSS parsing)
  - `@types/node`: 25.0.9 → 25.0.10
  - `@vitest/coverage-v8`: 4.0.17 → 4.0.18
  - `vitest`: 4.0.17 → 4.0.18 (test framework)
  - `prettier`: 3.8.0 → 3.8.1

  ## Playwright Package

  ### Token Reference Updates
  - Updated Box component spec to use new semantic overlay token:
    - `--lufa-token-color-background-overlay` → `--lufa-semantic-ui-overlay-backdrop`
    - Aligns with Phase 2A semantic token architecture
    - Maintains test compatibility

  ### Dependency Updates
  - `@playwright/experimental-ct-react`: 1.57.0 → 1.58.0 (Playwright component testing)
  - `@types/node`: 25.0.9 → 25.0.10
  - `@types/react`: 19.2.8 → 19.2.9
  - `eslint`: 9.22.0 → 9.39.2

  ## Themes Package

  ### Theme Placeholder Documentation
  - **Forest theme** (`src/forest.css`)
    - Enhanced documentation for Phase 6 implementation
    - Added usage example with data attributes
    - Added example token overrides structure (brand colors)
    - Clarified implementation roadmap
  - **Ocean theme** (`src/ocean.css`)
    - Enhanced documentation for Phase 6 implementation
    - Added usage example with data attributes
    - Added example token overrides structure (brand colors)
    - Clarified implementation roadmap

  ### Dependency Updates
  - `@types/node`: 25.0.9 → 25.0.10
  - `prettier`: 3.8.0 → 3.8.1

  ## Impact

  **CLI**: Significantly improved developer experience with comprehensive documentation and examples
  **Playwright**: Maintained test suite compatibility with Phase 2A token architecture
  **Themes**: Clearer Phase 6 implementation guidance for theme developers

  **Breaking Changes**: None

## 0.1.1

### Patch Changes

- fb79222: Replace TypeScript token imports with CSS custom properties in component stories

  This change refactors 21 component story files to use CSS custom properties (CSS variables) instead of TypeScript token imports. This makes the Storybook more flexible and reduces build-time dependencies on the tokens package.

  **Files updated:**
  - Layout stories (10 files): AspectRatio, Center, Container, Divider, Flex, Grid, Layout, Placeholder, Space, Stack
  - Display stories (6 files): Avatar, AvatarGroup, Badge, Card, Kbd, Paper
  - Feedback stories (1 file): Alert
  - Forms stories (2 files): Button, Input
  - Navigation stories (2 files): Breadcrumb, Steps

  **Changes:**
  - Removed `import tokens from '@grasdouble/lufa_design-system-tokens'` from all story files
  - Replaced all token references (e.g., `tokens.color.text.primary`) with CSS custom properties (e.g., `'var(--lufa-token-color-text-primary)'`)
  - Maintained identical visual appearance and functionality

  **Benefits:**
  - Enables runtime theme switching through CSS custom properties
  - Reduces TypeScript compilation overhead in Storybook
  - Makes stories more aligned with modern CSS practices
  - Simplifies build dependencies

## 0.1.0

### Minor Changes

- fef8ae4: Add CI/CD integration and cross-browser testing for Playwright component tests

  Infrastructure improvements:
  - Add GitHub Actions workflow for automated testing on PRs and main branch
  - Enable cross-browser testing: Chromium, Firefox, WebKit, Mobile Chrome, Mobile Safari
  - Add root-level test scripts: `pnpm ds:test`, `pnpm ds:test:ui`, `pnpm all:test`
  - Generate 166 visual regression snapshots across all browsers
  - Fix Pagination keyboard navigation test for WebKit/mobile browsers
  - Update AGENTS.md with comprehensive testing documentation
  - CI runs Chromium tests only for optimal build speed

  Test results:
  - 3222 passing tests (645 tests × 5 browsers)
  - 8 skipped tests (browser-specific limitations)
  - 0 failed tests
  - Test execution time: ~1.5 minutes for all browsers

## 0.0.1

### Patch Changes

- 603f643: Init playwright package
