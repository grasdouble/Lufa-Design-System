/**
 * Table Component - Utilities Generator Config
 *
 * Source of truth for Table.module.css, shared by the table and its sortable headers.
 * Run `pnpm generate:utilities Table` to regenerate the CSS file.
 *
 * No table element gets a `display`: some browsers then drop its role.
 */

const semantic = (name) => `var(--lufa-semantic-${name})`;
const spacing = (name) => semantic(`ui-spacing-${name}`);
const line = (width, color) => `${semantic(`ui-border-width-${width}`)} solid ${semantic(`ui-border-${color}`)}`;

/** The rows of the table itself, not those of a table in a cell. As specific as one class, to be easy to override. */
const cells = (section, cell) => `.table > :where(${section}) > :where(tr) > :where(${cell})`;
const SECTIONS = 'thead, tbody, tfoot';

module.exports = {
  component: 'Table',
  outputFile: 'Table.module.css',

  base: {
    width: '100%',
    'border-collapse': 'collapse',
    color: semantic('ui-text-primary'),
    'line-height': semantic('typography-body-line-height'),
  },

  utilities: {
    size: {
      property: ['--table-cell-block', '--table-cell-inline', 'font-size'],
      values: {
        sm: [spacing('tight'), spacing('compact'), semantic('typography-body-small')],
        md: [spacing('snug'), spacing('default'), semantic('typography-body-default')],
        lg: [spacing('default'), spacing('comfortable'), semantic('typography-body-large')],
      },
    },
  },

  custom: {
    scroller: {
      // Holds the visually hidden texts of the caption and cells, which would otherwise make the page scroll
      position: 'relative',
      'max-width': '100%',
      'overflow-x': 'auto',
      // Room for the focus ring of a control that is scrolled into view
      'scroll-padding-inline':
        'calc(var(--lufa-component-shared-focus-outline-width) + var(--lufa-component-shared-focus-outline-offset))',
    },
    caption: {
      'padding-block': spacing('compact'),
      color: semantic('ui-text-secondary'),
      'text-align': 'start',
      // A long word must not make the table wider than its rows
      'overflow-wrap': 'anywhere',
    },
    sort: {
      display: 'inline-flex',
      'align-items': 'center',
      gap: spacing('tight'),
      'min-height': spacing('comfortable'),
      margin: '0',
      padding: '0',
      color: 'inherit',
      font: 'inherit',
      'letter-spacing': 'inherit',
      'text-align': 'inherit',
      'background-color': 'transparent',
      border: '0',
      cursor: semantic('interactive-cursor-default'),
    },
  },

  selectors: [
    {
      selector: cells(SECTIONS, 'th, td'),
      properties: {
        padding: 'var(--table-cell-block) var(--table-cell-inline)',
        'text-align': 'start',
        'vertical-align': 'top',
        'border-block-end': line('thin', 'default'),
      },
    },
    {
      comment: 'Headers of columns and rows',
      selector: cells(SECTIONS, 'th'),
      properties: { 'font-weight': semantic('typography-font-weight-semibold') },
    },
    {
      selector: cells('thead', 'th, td'),
      properties: {
        'vertical-align': 'bottom',
        'border-block-end': line('medium', 'strong'),
      },
    },
    {
      selector: '.sort:hover',
      properties: { color: semantic('interactive-link-hover') },
    },
    {
      selector: '.sort:focus-visible, .scroller:focus-visible',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
      },
    },
  ],
};
