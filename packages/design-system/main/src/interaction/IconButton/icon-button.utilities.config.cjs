/**
 * IconButton Component - Utilities Generator Config
 *
 * Source of truth for IconButton.module.css, which only turns a Button into a square.
 * Run `pnpm generate:utilities IconButton` to regenerate the CSS file.
 */

module.exports = {
  component: 'IconButton',
  outputFile: 'IconButton.module.css',

  base: {
    // Keeps the square in a row that is too narrow
    'flex-shrink': '0',
  },

  utilities: {},

  // Two classes, to override the padding of the Button size whatever the order of the stylesheets
  selectors: ['sm', 'md', 'lg'].map((size) => ({
    ...(size === 'sm' && { comment: 'As wide as the Button is high' }),
    selector: `.iconbutton.size-${size}`,
    properties: {
      width: `var(--lufa-semantic-ui-height-${size})`,
      padding: '0',
    },
  })),
};
