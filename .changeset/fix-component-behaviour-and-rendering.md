---
"@grasdouble/lufa_design-system": minor
"@grasdouble/lufa_design-system-playwright": patch
"@grasdouble/lufa_design-system-tokens": patch
---

feat: add `useFormFieldControl`, and fix behaviour and rendering across components

**Added**

- `useFormFieldControl`, with its types, connects any native control (`select`, `textarea`, or your own) to `FormField`

**Visual changes to check**

- Icon: the glyph now fills its size. `lg` draws at 32px and `xl` at 40px; both used to draw at 24px. Inline icons sit on the text baseline at every size, as `md` already did
- Container: padding is part of the width. A container no longer overflows its parent, and each `size` is narrower by its inline padding (32px by default)
- Divider: `spacing` applies above and below a horizontal line, or at the inline start and end of a vertical one, instead of on all four sides. Lines now align with their parent and no longer overflow it

**Removed**

- The generated CSS classes `lufa-show-*`, `lufa-hide-from-*`, and `lufa-*-override`. Use the `show`, `hide`, `showFrom`, and `hideFrom` props; the only visibility classes are now `lufa-hide` and `lufa-hide-at-<range>`

- The unused `@headlessui/react` and `@heroicons/react` dependencies. The public API does not change and the install is smaller

**Browser support**

- Responsive visibility uses media query range syntax, which requires Chrome 104, Firefox 63, or Safari 16.4

**Fixed**

- Responsive visibility: `Flex`, `Grid`, `Stack`, and `Center` keep their own display when shown, combined props all apply, and fractional viewport widths are covered
- AspectRatio: custom ratios no longer collapse to zero height
- Button: a disabled or loading button rendered as a link or a custom component can no longer be activated or focused. An explicit `type` reaches custom components
- Button and Input: look disabled inside `<fieldset disabled>`
- Button: with reduced motion, transitions and the loading animation stop. Other transitions only cover the properties that change
- Link: an explicit `target` and `rel` reach custom components, which no longer receive a default `target="_self"`
- Portal: no hydration error after server rendering
- FormField: the label follows a control that sets its own `id`
- Input: focus stays visible in forced colors. `--lufa-component-input-focus-outline` is now a transparent outline instead of `none`
- DotNav, Divider, and the Badge dot stay visible in forced colors
- Accordion: the indicator follows the text direction, and the summary shows the shared focus ring
- Badge: the tighter padding of `dot` follows the text direction
