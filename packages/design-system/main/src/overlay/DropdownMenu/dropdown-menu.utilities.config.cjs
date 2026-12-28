/**
 * DropdownMenu Component - Utilities Generator Config
 *
 * Source of truth for DropdownMenu.module.css, shared by the menu and its parts.
 * Run `pnpm generate:utilities DropdownMenu` to regenerate the CSS file.
 *
 * The surface is the one of a popover, so the menu uses the popover tokens.
 */

const { anchoredAreas, anchoredBase } = require('../internal/anchored-surface.config.cjs');

const popover = (name) => `var(--lufa-component-popover-${name})`;
const spacing = (name) => `var(--lufa-semantic-ui-spacing-${name})`;

const BORDER = `var(--lufa-semantic-ui-border-width-thin) solid ${popover('border')}`;

module.exports = {
  component: 'DropdownMenu',
  outputFile: 'DropdownMenu.module.css',

  base: {
    ...anchoredBase({ offset: spacing('tight'), maxWidth: popover('max-width'), zIndex: popover('z-index') }),
    padding: spacing('compact'),
    color: popover('text'),
    'background-color': popover('background'),
    border: BORDER,
    // A radius much larger than the padding would cut the first and the last items
    'border-radius': `min(${popover('border-radius')}, ${spacing('default')})`,
    'box-shadow': popover('shadow'),
  },

  utilities: {},

  custom: {
    item: {
      display: 'flex',
      'align-items': 'center',
      gap: spacing('compact'),
      'box-sizing': 'border-box',
      width: '100%',
      margin: '0',
      padding: `${spacing('compact')} ${spacing('snug')}`,
      color: 'inherit',
      font: 'inherit',
      'letter-spacing': 'inherit',
      'text-align': 'start',
      'text-decoration': 'none',
      'background-color': 'transparent',
      border: '0',
      'border-radius': `min(var(--lufa-semantic-ui-border-radius-small), ${spacing('compact')})`,
      cursor: 'var(--lufa-semantic-interactive-cursor-default)',
      'user-select': 'none',
    },
    label: {
      'min-width': '0',
    },
    heading: {
      padding: `${spacing('tight')} ${spacing('snug')}`,
      color: 'var(--lufa-semantic-ui-text-secondary)',
      'font-size': 'var(--lufa-semantic-typography-caption)',
      'font-weight': 'var(--lufa-semantic-typography-font-weight-semibold)',
    },
    separator: {
      margin: `${spacing('compact')} 0`,
      'border-top': BORDER,
    },
  },

  selectors: [
    ...anchoredAreas('.dropdownmenu', ['bottom'], ['start', 'end']),
    {
      comment: 'A menu without items receives the focus itself',
      selector: '.dropdownmenu:focus-visible, .item:focus-visible',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        // Inside, because the menu would cut it
        'outline-offset': 'calc(-1 * var(--lufa-component-shared-focus-outline-width))',
      },
    },
    {
      comment: 'The pointer also moves the focus, so one item is highlighted',
      selector: '.item:focus',
      properties: { 'background-color': 'var(--lufa-semantic-interactive-background-hover)' },
    },
    {
      selector: '.item.danger',
      properties: { color: 'var(--lufa-semantic-ui-text-error)' },
    },
    {
      comment: 'Solid, because the light error background is the one of the menu in some themes',
      selector: '.item.danger:focus',
      properties: {
        color: 'var(--lufa-semantic-interactive-action-destructive-on)',
        'background-color': 'var(--lufa-semantic-interactive-action-destructive-default)',
        'outline-color': 'currentcolor',
      },
    },
    {
      comment: 'Disabled — an item without its variant colour',
      selector: ".item[aria-disabled='true']",
      properties: {
        color: 'var(--lufa-semantic-ui-text-tertiary)',
        cursor: 'var(--lufa-semantic-interactive-cursor-disabled)',
      },
    },
    {
      comment: 'Forced colors — the background is replaced, so an outline always marks the item',
      selector: '.item:focus',
      media: '(forced-colors: active)',
      properties: {
        outline: 'var(--lufa-component-shared-focus-outline-width) solid Highlight',
        'outline-offset': 'calc(-1 * var(--lufa-component-shared-focus-outline-width))',
      },
    },
  ],
};
