---
'@grasdouble/lufa_design-system': patch
'@grasdouble/lufa_design-system-playwright': patch
'@grasdouble/lufa_design-system-tokens': patch
---

fix: letter-spacing tokens follow the font size again

The four letter-spacing tokens that are not zero were published in `rem`, with values so small that they had almost no effect. They now have the documented `em` values, in `tokens.css`, in the JSON files, and in the `style.css` of the components.

| Token                                                | Before         | Now       |
| ---------------------------------------------------- | -------------- | --------- |
| `--lufa-primitive-typography-letter-spacing-tighter` | `-0.0025rem`   | `-0.04em` |
| `--lufa-primitive-typography-letter-spacing-tight`   | `-0.00125rem`  | `-0.02em` |
| `--lufa-primitive-typography-letter-spacing-wide`    | `0.003125rem`  | `0.05em`  |
| `--lufa-primitive-typography-letter-spacing-wider`   | `0.00625rem`   | `0.1em`   |

**What changes on your pages**

- Text that uses one of these tokens, or `--lufa-core-typography-heading-letter-spacing`, is visibly tighter or wider, and its lines can break at another place. Check your headings and uppercase labels
- The components look the same: none of them uses these tokens
- If you replaced these tokens with your own values because they had no effect, you can remove your values
