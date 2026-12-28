/**
 * Popover Component - Utilities Generator Config
 *
 * Source of truth for Popover.module.css.
 * Run `pnpm generate:utilities Popover` to regenerate the CSS file.
 */

const { anchoredAreas, anchoredBase } = require('../internal/anchored-surface.config.cjs');

const token = (name) => `var(--lufa-component-popover-${name})`;

module.exports = {
  component: 'Popover',
  outputFile: 'Popover.module.css',

  base: {
    ...anchoredBase({ offset: token('offset'), maxWidth: token('max-width'), zIndex: token('z-index') }),
    padding: token('padding'),
    color: token('text'),
    'background-color': token('background'),
    border: `var(--lufa-semantic-ui-border-width-thin) solid ${token('border')}`,
    // A radius larger than the padding would cut the content
    'border-radius': `min(${token('border-radius')}, ${token('padding')})`,
    'box-shadow': token('shadow'),
  },

  utilities: {},

  selectors: [
    ...anchoredAreas('.popover', ['top', 'bottom'], ['start', 'center', 'end']),
    {
      comment: 'The surface receives the focus when it opens',
      selector: '.popover:focus-visible',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
      },
    },
  ],
};
