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

  base: { ...field.base, display: 'block' },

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
    ...field.stateSelectors('.textarea', { disabledTextColor: 'var(--lufa-semantic-ui-text-tertiary)' }),
    ...field.extendedStateSelectors('.textarea'),
    {
      comment: 'Read-only — a line style, not a color',
      selector: '.textarea:read-only:not(:disabled)',
      properties: {
        'border-style': 'dashed',
      },
    },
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
