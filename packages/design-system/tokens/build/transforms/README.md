# Custom Transforms

This directory contains the custom Style Dictionary transforms of the tokens package. `style-dictionary.config.js` registers them.

| Transform                     | Source                                                               | Platforms     |
| ----------------------------- | -------------------------------------------------------------------- | ------------- |
| `size/rem/fluid`              | [`size-rem-fluid.js`](./size-rem-fluid.js)                           | `css`, `json` |
| `shadow/css/shorthand-custom` | [`shadow-css-shorthand-custom.js`](./shadow-css-shorthand-custom.js) | `css`         |

## Table of Contents

1. [`size/rem/fluid`](#sizeremfluid)
2. [`shadow/css/shorthand-custom`](#shadowcssshorthand-custom)
3. [Registration](#registration)
4. [Checks](#checks)
5. [Related Files](#related-files)

---

## `size/rem/fluid`

Converts `px` dimensions to `rem` and leaves every other unit and fluid `clamp()` values unchanged. It replaces the built-in `size/rem`, which throws an error on a `clamp()` value and does not convert `px` to `rem`.

The export is `sizeRemFluid`:

- `type`: `'value'` (changes the token value)
- `transitive`: `true` (also runs on values that come from a reference)
- `filter`: selects the tokens with `$type: "dimension"`
- `transform`: divides a `px` or unitless number by 16 and adds `rem`

No metadata is necessary for a fluid token: the transform reads only the type and the value.

### Conversion

| `$value`                 | Result                   |
| ------------------------ | ------------------------ |
| `16px`                   | `1rem`                   |
| `24px`                   | `1.5rem`                 |
| `0`                      | `0rem`                   |
| `1.4rem`                 | `1.4rem`                 |
| `-0.04em`                | `-0.04em`                |
| `clamp(1rem, 1vw, 2rem)` | `clamp(1rem, 1vw, 2rem)` |

- Only a single `px` or unitless number is converted. A unitless number counts as `px`.
- Any other value is returned unchanged. A resolved reference is already in `rem`, so it is not converted twice.

### Token Examples

A fluid font size, from `src/primitives/typography-font-sizes.json`:

```json
{
  "primitive": {
    "typography": {
      "font-size": {
        "2xl": {
          "$value": "clamp(1.25rem, 1rem + 1vw, 1.5rem)",
          "$type": "dimension"
        }
      }
    }
  }
}
```

A simple dimension, from `src/primitives/spacing.json`:

```json
{
  "primitive": {
    "spacing": {
      "16": {
        "$value": "16px",
        "$type": "dimension"
      }
    }
  }
}
```

The result in `dist/tokens.css`:

```css
[data-theme] {
  --lufa-primitive-typography-font-size-2xl: clamp(1.25rem, 1rem + 1vw, 1.5rem);
  --lufa-primitive-spacing-16: 1rem;
}
```

---

## `shadow/css/shorthand-custom`

Converts a shadow object to the CSS shorthand. It replaces the built-in `shadow/css/shorthand`.

The export is `shadowCssShorthandCustom`. It is a transitive `value` transform and runs on tokens with `$type: "shadow"`:

- A string is returned unchanged.
- An object becomes `offsetX offsetY blur spread color`, with `inset` first when `inset` is `true`.
- An array of objects becomes a list separated by commas.

A missing offset, blur or spread becomes `0`. A missing color becomes `transparent`. The lengths keep their unit: they are not converted to `rem`.

```javascript
// Input
{ offsetX: '0px', offsetY: '1px', blur: '2px', spread: '0px', color: 'rgba(0, 0, 0, 0.05)' }

// Output
'0px 1px 2px 0px rgba(0, 0, 0, 0.05)'
```

---

## Registration

This extract of `style-dictionary.config.js` shows only the lines for the custom transforms:

```javascript
import { shadowCssShorthandCustom } from './build/transforms/shadow-css-shorthand-custom.js';
import { sizeRemFluid } from './build/transforms/size-rem-fluid.js';

StyleDictionary.registerTransform(sizeRemFluid);
StyleDictionary.registerTransform(shadowCssShorthandCustom);

export default {
  platforms: {
    css: {
      transforms: [
        // ...
        'size/rem/fluid',
        // ...
        'shadow/css/shorthand-custom',
      ],
    },
    json: {
      transforms: [
        // ...
        'size/rem/fluid',
        // ...
      ],
    },
  },
};
```

The platforms list their transforms and do not use `transformGroup: 'css'`, so that the built-in `size/rem` does not run.

---

## Checks

Build the tokens from the root of the repository:

```bash
pnpm ds:tokens:build
```

Or from the package:

```bash
cd packages/design-system/tokens
pnpm build

# A fluid value stays a clamp()
grep -e "--lufa-primitive-typography-font-size-2xl:" dist/tokens.css

# A simple value is in rem
grep -e "--lufa-primitive-spacing-16:" dist/tokens.css
```

In the package, `pnpm test:shadow` tests the shadow transform and `pnpm test:size-rem` tests `size/rem/fluid`.

---

## Related Files

- [`style-dictionary.config.js`](../../style-dictionary.config.js) - Registration and transform lists
- [`shadow-css-shorthand-custom.test.js`](./shadow-css-shorthand-custom.test.js) - Tests of the shadow transform
- [`size-rem-fluid.test.js`](./size-rem-fluid.test.js) - Tests of `size/rem/fluid`
- [`src/primitives/typography-font-sizes.json`](../../src/primitives/typography-font-sizes.json) - 7 fluid font sizes
- [`src/core/layout/`](../../src/core/layout/) - 4 fluid layout tokens
