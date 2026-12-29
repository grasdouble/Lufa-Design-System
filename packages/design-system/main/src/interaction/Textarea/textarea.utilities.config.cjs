/**
 * Textarea Component - Utilities Generator Config
 *
 * Source of truth for Textarea.module.css, with the styles shared in `field-control.config.cjs`.
 * Run `pnpm generate:utilities Textarea` to regenerate the CSS file.
 */

const field = require('../field-control.config.cjs');

module.exports = {
  component: 'Textarea',
  outputFile: 'Textarea.module.css',

  base: {
    ...field.base,
    display: 'block',
    // Pill-shaped themes would curve a tall box over its own text.
    'border-radius': 'min(var(--lufa-component-input-border-radius), var(--lufa-component-input-padding-md-inline))',
  },

  utilities: {
    ...field.utilities,
    resize: {
      property: 'resize',
      values: {
        none: 'none',
        vertical: 'vertical',
      },
    },
  },

  selectors: [
    ...field.stateSelectors('.textarea'),
    ...field.extendedStateSelectors('.textarea'),
    ...field.readOnlySelectors('.textarea'),
    {
      comment: 'Grows with its content',
      selector: '.autoGrow',
      properties: {
        'field-sizing': 'content',
      },
    },
    // `field-sizing: content` ignores `rows`, so the same height is given as a minimum.
    ...field.SIZES.map((size) => ({
      selector: `.autoGrow.size-${size}`,
      properties: {
        'min-height': `calc(var(--textarea-rows) * 1lh + 2 * (var(--lufa-component-input-padding-${size}-block) + var(--lufa-component-input-border-width)))`,
      },
    })),
  ],
};
