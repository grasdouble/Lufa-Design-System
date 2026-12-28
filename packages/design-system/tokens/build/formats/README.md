# CSS Variables with Modes (`css/variables-with-modes`)

Style Dictionary format that writes `tokens/dist/tokens.css`. It produces no `:root` block and no media queries. Each token gets its light, dark and high-contrast values from its `$extensions.lufa.modes`.

Source: `css-variables-with-modes.js`. Tests: `css-variables-with-modes.test.js` (`node:test`).

## Output

The file uses four selector groups. The head of `tokens/dist/tokens.css`:

```css
[data-theme] {
  --lufa-primitive-border-width-scale-thin: 0.0625rem; /** Thin border width - subtle borders */
  /* ... every token without modes ... */
}

[data-theme],
[data-theme][data-mode='light'] {
  /* ... every token with modes, light value ... */
}

[data-theme][data-mode='dark'] {
  /* ... dark values ... */
}

[data-theme][data-mode='high-contrast'] {
  /* ... high-contrast values ... */
}
```

| Selector                                        | Declares                                       |
| ----------------------------------------------- | ---------------------------------------------- |
| `[data-theme]`                                  | Tokens without `modes`: the same in every mode |
| `[data-theme], [data-theme][data-mode='light']` | Tokens with `modes`: light value (`$value`)    |
| `[data-theme][data-mode='dark']`                | Tokens with `modes`: `modes.dark`              |
| `[data-theme][data-mode='high-contrast']`       | Tokens with `modes`: `modes['high-contrast']`  |

A token the base sets per mode (the core colours) cannot be overridden in the bare `[data-theme]` block once `data-mode` is set, because the mode blocks have higher specificity; override it in each mode's block. A token the base sets once in `[data-theme]` (structural tokens, and semantic tokens such as `--lufa-semantic-ui-background-page`) takes a bare-block override in every mode, so a light colour there also shows in dark and high contrast.

## Behaviour

- **Split.** A token with a non-empty `$extensions.lufa.modes` object goes in the mode groups; every other token goes in `[data-theme]`.
- **Light.** `$value`.
- **Dark.** `modes.dark`. If it is missing, the format logs a warning and uses `$value`.
- **High contrast.** `modes['high-contrast']`. If it is missing, `modes.dark` is used.
- **Names.** `--lufa-` followed by the token path joined with `-`.
- **References.** With `outputReferences: true`, `{a.b.c}` becomes `var(--lufa-a-b-c)`. Mode values are read from the source, not the transformed copy, so a mode value that references a token is kept as a reference (see `getModes`).
- **Descriptions.** A token's `$description` is written as a `/** … */` comment after its declaration in the light (`$value`) group and in `[data-theme]`.

## Registration

`tokens/style-dictionary.config.js` registers the format and uses it for `tokens.css`:

```js
import { cssVariablesWithModes, getModes } from './build/formats/css-variables-with-modes.js';

StyleDictionary.registerFormat(cssVariablesWithModes);

// in platforms.css.files
{
  destination: 'tokens.css',
  format: 'css/variables-with-modes',
  options: { outputReferences: true, prefix: 'lufa' },
}
```

`getModes(token)` returns the `modes` object as written in the source. The config also uses it to read mode values.
