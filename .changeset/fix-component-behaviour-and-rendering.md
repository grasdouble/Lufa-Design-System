---
'@grasdouble/lufa_design-system': minor
'@grasdouble/lufa_design-system-playwright': patch
'@grasdouble/lufa_design-system-tokens': minor
---

feat: add form controls (`Textarea`, `Select`, `Checkbox`, `Switch`, `RadioGroup`, `Radio`), overlays (`Modal`, `Tooltip`, `Popover`, `DropdownMenu`), feedback (`Spinner`, `Toaster`), navigation (`Breadcrumb`, `Pagination`, `Tabs`), content (`Table`), `IconButton` and `useFormFieldControl`, and fix behaviour and rendering across components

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
