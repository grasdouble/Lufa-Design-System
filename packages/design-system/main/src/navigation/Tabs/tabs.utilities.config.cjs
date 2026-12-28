/**
 * Tabs Component - Utilities Generator Config
 *
 * Source of truth for Tabs.module.css, shared by the tabs, their list and their panels.
 * Run `pnpm generate:utilities Tabs` to regenerate the CSS file.
 */

const semantic = (name) => `var(--lufa-semantic-${name})`;
const spacing = (name) => semantic(`ui-spacing-${name}`);

const RING = 'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)';
const FAST = `${semantic('ui-transition-duration-fast')} ${semantic('ui-transition-timing-function-default')}`;
const FORCED_COLORS = '(forced-colors: active)';

module.exports = {
  component: 'Tabs',
  outputFile: 'Tabs.module.css',

  utilities: {
    size: {
      property: ['min-height', 'padding-inline', 'font-size'],
      values: {
        sm: [semantic('ui-height-sm'), spacing('snug'), semantic('typography-body-small')],
        md: [semantic('ui-height-md'), spacing('default'), semantic('typography-body-default')],
        lg: [semantic('ui-height-lg'), spacing('comfortable'), semantic('typography-body-large')],
      },
    },
  },

  custom: {
    list: {
      display: 'flex',
      'flex-wrap': 'wrap',
      'border-block-end': `${semantic('ui-border-width-thin')} solid ${semantic('ui-border-default')}`,
    },
    tab: {
      display: 'inline-flex',
      'align-items': 'center',
      gap: spacing('compact'),
      'box-sizing': 'border-box',
      'max-width': '100%',
      margin: '0',
      'padding-block': spacing('tight'),
      color: semantic('ui-text-secondary'),
      'font-family': 'inherit',
      'font-weight': semantic('typography-font-weight-medium'),
      'line-height': semantic('typography-body-line-height'),
      'letter-spacing': 'inherit',
      'text-align': 'start',
      'overflow-wrap': 'anywhere',
      'background-color': 'transparent',
      border: '0',
      'border-block-end': `${semantic('ui-border-width-medium')} solid transparent`,
      cursor: semantic('interactive-cursor-default'),
      transition: `color ${FAST}, border-color ${FAST}`,
    },
    panel: {
      'padding-block': spacing('default'),
    },
  },

  selectors: [
    {
      selector: '.tab:hover',
      properties: { color: semantic('ui-text-primary') },
    },
    {
      comment: 'The line, not only the color, marks the selected tab',
      selector: ".tab[aria-selected='true']",
      properties: {
        color: semantic('ui-text-primary'),
        'border-block-end-color': semantic('interactive-action-primary-default'),
      },
    },
    {
      selector: ".tab[aria-disabled='true']",
      properties: {
        color: semantic('ui-text-tertiary'),
        cursor: semantic('interactive-cursor-disabled'),
      },
    },
    {
      comment: 'Inside, because the next tab and the line of the list are right next to it',
      selector: '.tab:focus-visible',
      properties: {
        outline: RING,
        'outline-offset': 'calc(-1 * var(--lufa-component-shared-focus-outline-width))',
      },
    },
    {
      selector: '.panel:focus-visible',
      properties: {
        outline: RING,
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
      },
    },
    {
      comment: 'Over any display of the consumer, also an inline one',
      selector: '.panel[hidden]',
      properties: { display: 'none !important' },
    },
    {
      comment: 'Forced colors — a transparent line would become visible under every tab',
      selector: ".tab:not([aria-selected='true'])",
      media: FORCED_COLORS,
      properties: { 'border-block-end-color': 'Canvas' },
    },
    {
      selector: ".tab[aria-selected='true']",
      media: FORCED_COLORS,
      properties: { 'border-block-end-color': 'Highlight' },
    },
    {
      selector: ".tab[aria-disabled='true']",
      media: FORCED_COLORS,
      properties: { color: 'GrayText' },
    },
    {
      comment: 'Reduced motion — no state transition',
      selector: '.tab',
      media: '(prefers-reduced-motion: reduce)',
      properties: { transition: 'none' },
    },
  ],
};
