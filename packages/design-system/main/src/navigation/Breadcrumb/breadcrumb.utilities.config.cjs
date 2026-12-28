/**
 * Breadcrumb Component - Utilities Generator Config
 *
 * Source of truth for Breadcrumb.module.css, shared by the breadcrumb and its items.
 * Run `pnpm generate:utilities Breadcrumb` to regenerate the CSS file.
 */

const TIGHT = 'var(--lufa-semantic-ui-spacing-tight)';

module.exports = {
  component: 'Breadcrumb',
  outputFile: 'Breadcrumb.module.css',

  base: {
    color: 'var(--lufa-semantic-ui-text-secondary)',
    'font-size': 'var(--lufa-semantic-typography-body-small)',
    'line-height': 'var(--lufa-semantic-typography-body-line-height)',
  },

  utilities: {},

  custom: {
    // Safari keeps the role of a list without markers inside a `nav`
    list: {
      display: 'flex',
      'flex-wrap': 'wrap',
      margin: '0',
      padding: '0',
      'list-style': 'none',
    },
    item: {
      display: 'flex',
      'align-items': 'center',
      'min-width': '0',
    },
    separator: {
      'margin-inline': TIGHT,
    },
  },

  selectors: [
    {
      comment: 'Two classes, to override the inline display of Link whatever the order of the stylesheets',
      selector: '.item .content',
      properties: {
        display: 'block',
        'min-width': '0',
        'padding-block': TIGHT,
        'overflow-wrap': 'anywhere',
      },
    },
    {
      comment: 'No separator before the first item',
      selector: '.item:first-child .separator',
      properties: { display: 'none' },
    },
    {
      comment: 'Alone in its rule: a browser that does not know :dir() ignores the whole rule',
      selector: '.separator:dir(rtl)',
      properties: { transform: 'scaleX(-1)' },
    },
  ],
};
