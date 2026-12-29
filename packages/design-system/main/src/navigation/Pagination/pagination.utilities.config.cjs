/**
 * Pagination Component - Utilities Generator Config
 *
 * Source of truth for Pagination.module.css. The pages and the steps use the styles of Button.
 * Run `pnpm generate:utilities Pagination` to regenerate the CSS file.
 */

const TIGHT = 'var(--lufa-semantic-ui-spacing-tight)';

module.exports = {
  component: 'Pagination',
  outputFile: 'Pagination.module.css',

  utilities: {},

  custom: {
    // Safari keeps the role of a list without markers inside a `nav`
    list: {
      display: 'flex',
      'flex-wrap': 'wrap',
      'align-items': 'center',
      gap: TIGHT,
      margin: '0',
      padding: '0',
      'list-style': 'none',
    },
    gap: {
      'min-width': 'var(--lufa-semantic-ui-spacing-comfortable)',
      color: 'var(--lufa-semantic-ui-text-secondary)',
      'text-align': 'center',
    },
  },

  selectors: [
    // Two classes, to override the padding of the Button size whatever the order of the stylesheets
    ...['sm', 'md', 'lg'].map((size) => ({
      ...(size === 'sm' && { comment: 'At least as wide as the Button is high' }),
      selector: `.page.size-${size}`,
      properties: {
        'box-sizing': 'border-box', // A link adds its padding otherwise, unlike a button
        'min-width': `var(--lufa-semantic-ui-height-${size})`,
        'padding-inline': TIGHT,
      },
    })),
    {
      comment: 'A step that leads nowhere can have the focus: only its icon fades, not its ring',
      selector: ".step[aria-disabled='true']",
      properties: {
        opacity: '1',
        'pointer-events': 'none',
      },
    },
    {
      selector: ".step[aria-disabled='true'] > span",
      properties: { opacity: 'var(--lufa-component-button-state-disabled-opacity)' },
    },
    {
      comment: 'Alone in its rule: a browser that does not know :dir() ignores the whole rule',
      selector: '.step:dir(rtl) > span',
      properties: { transform: 'scaleX(-1)' },
    },
  ],
};
