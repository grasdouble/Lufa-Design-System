/**
 * Select Component - Utilities Generator Config
 *
 * Source of truth for Select.module.css, with the styles shared in `field-control.config.cjs`.
 * Run `pnpm generate:utilities Select` to regenerate the CSS file.
 */

const field = require('../field-control.config.cjs');

const DISABLED_TEXT = 'var(--lufa-semantic-ui-text-tertiary)';

/** Same pairs as `CONTROL_ICON_SIZE`. */
const ICON_SIZE = { sm: 'xs', md: 'sm', lg: 'md' };

module.exports = {
  component: 'Select',
  outputFile: 'Select.module.css',

  base: {
    ...field.base,
    display: 'block',
    margin: '0',
    appearance: 'none',
    'text-overflow': 'ellipsis',
    cursor: 'var(--lufa-semantic-interactive-cursor-default)',
  },

  utilities: {
    ...field.utilities,
    chevron: {
      property: 'inset-inline-end',
      values: Object.fromEntries(
        field.SIZES.map((size) => [size, `var(--lufa-component-input-padding-${size}-inline)`])
      ),
    },
  },

  selectors: [
    ...field.stateSelectors('.select', { disabledTextColor: DISABLED_TEXT }),
    ...field.extendedStateSelectors('.select'),
    {
      comment: 'Browsers fade a disabled select, which would undo the contrast of its text',
      selector: '.select:disabled',
      properties: {
        opacity: '1',
      },
    },
    ...field.SIZES.map((size) => ({
      ...(size === 'sm' && { comment: 'Room for the chevron at the inline end' }),
      selector: `.select.size-${size}`,
      properties: {
        'padding-inline-end': `calc(var(--lufa-component-input-padding-${size}-inline) + var(--lufa-component-shared-icon-size-${ICON_SIZE[size]}) + var(--lufa-component-input-icon-spacing))`,
      },
    })),
    {
      comment: 'Native list, where the browser lets it be styled',
      selector: '.select :is(option, optgroup)',
      properties: {
        color: 'var(--lufa-component-input-text-default)',
        'background-color': 'var(--lufa-component-input-background-default)',
      },
    },
    {
      selector: '.select :is(option, optgroup):disabled',
      properties: {
        color: DISABLED_TEXT,
      },
    },
    {
      comment: 'Wrapper — places the chevron over the select and gives it its color',
      selector: '.root',
      properties: {
        position: 'relative',
        display: 'block',
        color: 'var(--lufa-component-input-text-default)',
      },
    },
    {
      comment: 'Chevron — clicks go through to the select',
      selector: '.chevron',
      properties: {
        position: 'absolute',
        'inset-block': '0',
        'margin-block': 'auto',
        'pointer-events': 'none',
      },
    },
    {
      selector: '.select:disabled + .chevron',
      properties: {
        color: DISABLED_TEXT,
      },
    },
    {
      comment: 'Forced colors — the chevron of a disabled select matches its text',
      selector: '.select:disabled + .chevron',
      media: '(forced-colors: active)',
      properties: {
        color: 'GrayText',
      },
    },
  ],
};
