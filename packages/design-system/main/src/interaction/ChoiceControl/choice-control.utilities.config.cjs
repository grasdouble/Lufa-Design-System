/**
 * ChoiceControl Component - Utilities Generator Config
 *
 * Source of truth for ChoiceControl.module.css, the styles of Checkbox, Radio and Switch.
 * Run `pnpm generate:utilities ChoiceControl` to regenerate the CSS file.
 *
 * The native input is transparent and fills a target of at least 24px. The visible box is the
 * element after it, in the same grid cell, so its state comes from the input: `:checked`,
 * `:indeterminate`, `:disabled` (also through a fieldset) and `:focus-visible`.
 */

const BORDER_WIDTH = 'var(--choice-border-width)';
const BOX_SIZE = 'var(--choice-box-size)';
const TARGET = 'var(--lufa-component-shared-icon-size-md)';
const FILL = 'var(--lufa-semantic-interactive-action-primary-default)';
const FILL_HOVER = 'var(--lufa-semantic-interactive-action-primary-hover)';
const DISABLED_TEXT = 'var(--lufa-semantic-ui-text-tertiary)';
/** Space between the thumb of a switch and the border of its track. */
const THUMB_GAP = 'var(--lufa-semantic-ui-border-width-medium)';

const FORCED_COLORS = '(forced-colors: active)';

module.exports = {
  component: 'ChoiceControl',
  outputFile: 'ChoiceControl.module.css',

  utilities: {
    size: {
      property: ['--choice-box-size', 'font-size'],
      values: {
        sm: ['var(--lufa-component-shared-icon-size-xs)', 'var(--lufa-component-input-font-size-sm)'],
        md: ['var(--lufa-component-shared-icon-size-sm)', 'var(--lufa-component-input-font-size-md)'],
        lg: ['var(--lufa-component-shared-icon-size-md)', 'var(--lufa-component-input-font-size-lg)'],
      },
    },
  },

  custom: {
    root: {
      '--choice-border-width': 'var(--lufa-semantic-ui-border-width-thin)',
      '--choice-box-width': BOX_SIZE,
      '--choice-line': '1lh',
      '--choice-row': `max(${TARGET}, var(--choice-line))`,
      display: 'grid',
      'grid-template-columns': 'auto minmax(0, 1fr)',
      'grid-template-rows': 'auto 1fr',
      'font-family': 'var(--lufa-component-input-font-family)',
      'line-height': 'var(--lufa-component-input-line-height)',
      color: 'var(--lufa-semantic-ui-text-primary)',
    },
    input: {
      'grid-area': '1 / 1',
      'box-sizing': 'border-box',
      width: `max(${TARGET}, var(--choice-box-width))`,
      height: 'var(--choice-row)',
      margin: '0',
      appearance: 'none',
      'font-size': 'inherit',
      'line-height': 'inherit',
      'background-color': 'transparent',
      border: '0',
      outline: 'none',
      cursor: 'var(--lufa-semantic-interactive-cursor-default)',
    },
    box: {
      'grid-area': '1 / 1',
      'place-self': 'center',
      position: 'relative',
      display: 'grid',
      'place-items': 'center',
      'box-sizing': 'border-box',
      width: 'var(--choice-box-width)',
      height: BOX_SIZE,
      color: 'var(--lufa-semantic-ui-background-on-primary)',
      'background-color': 'var(--lufa-semantic-ui-background-surface-default)',
      border: `${BORDER_WIDTH} solid var(--lufa-semantic-interactive-border-default)`,
      'border-radius': 'var(--lufa-semantic-ui-border-radius-full)',
      'pointer-events': 'none',
    },
    text: {
      'grid-area': '1 / 2 / span 2',
      display: 'grid',
      'justify-items': 'start',
      gap: 'var(--lufa-component-form-field-gap)',
    },
    // The label holds the space next to the box and fills the target, so there is no dead area.
    label: {
      'padding-block': 'calc((var(--choice-row) - var(--choice-line)) / 2)',
      'padding-inline-start': 'var(--lufa-semantic-ui-spacing-compact)',
      cursor: 'var(--lufa-semantic-interactive-cursor-default)',
    },
    feedback: {
      'padding-inline-start': 'var(--lufa-semantic-ui-spacing-compact)',
    },
  },

  selectors: [
    {
      comment: 'Without a visible label, the column stays as wide as the target, even in a stretched root',
      selector: '.root.bare',
      properties: { display: 'inline-grid', 'grid-template-columns': 'max-content' },
    },
    {
      comment: 'Invalid — a thicker border, so that color is not the only cue',
      selector: '.root.invalid',
      properties: { '--choice-border-width': 'var(--lufa-semantic-ui-border-width-medium)' },
    },

    // Kinds
    {
      comment: 'Checkbox — square box; the corners are capped, so that no theme makes it look like a radio',
      selector: '.checkbox > .box',
      properties: { 'border-radius': `min(var(--lufa-semantic-ui-border-radius-small), calc(${BOX_SIZE} / 4))` },
    },
    {
      comment: 'The mark that matches the state is shown',
      selector: '.box > .mark',
      properties: { display: 'none', width: '100%', height: '100%' },
    },
    {
      selector: '.input:checked:not(:indeterminate) + .box > .mark-checked, .input:indeterminate + .box > .mark-mixed',
      properties: { display: 'inline-flex' },
    },
    {
      comment: 'Radio — dot',
      selector: '.radio > .input:checked + .box::before',
      properties: {
        content: "''",
        width: '50%',
        height: '50%',
        'background-color': 'currentColor',
        'border-radius': 'var(--lufa-semantic-ui-border-radius-full)',
      },
    },
    {
      comment: 'Switch — track and thumb',
      selector: '.root.switch',
      properties: { '--choice-box-width': `calc(2 * ${BOX_SIZE})` },
    },
    {
      selector: '.switch > .box::before',
      properties: {
        content: "''",
        position: 'absolute',
        'inset-block-start': THUMB_GAP,
        'inset-inline-start': THUMB_GAP,
        height: `calc(100% - 2 * ${THUMB_GAP})`,
        'aspect-ratio': '1',
        'background-color': 'currentColor',
        'border-radius': 'var(--lufa-semantic-ui-border-radius-full)',
        transition: 'inset-inline-start var(--lufa-semantic-ui-transition-duration-fast)',
      },
    },
    {
      comment: 'On — the track is twice as wide as high, so the thumb moves by one height',
      selector: '.switch > .input:checked + .box::before',
      properties: { 'inset-inline-start': `calc(${BOX_SIZE} + ${THUMB_GAP})` },
    },
    {
      selector: '.switch > .input:not(:checked) + .box',
      properties: { color: 'var(--lufa-semantic-interactive-border-default)' },
    },

    // States, in increasing priority
    {
      comment: 'Hover',
      selector: '.input:hover + .box',
      properties: { 'border-color': 'var(--lufa-semantic-interactive-border-hover)' },
    },
    {
      comment: 'Checked or mixed (a radio group without a choice also matches `:indeterminate`)',
      selector: '.input:checked + .box, :where(.checkbox) > .input:indeterminate + .box',
      properties: { 'background-color': FILL, 'border-color': FILL },
    },
    {
      selector: '.input:checked:hover + .box, :where(.checkbox) > .input:indeterminate:hover + .box',
      properties: { 'background-color': FILL_HOVER, 'border-color': FILL_HOVER },
    },
    {
      comment: 'Invalid',
      selector: '.root.invalid > .input + .box',
      properties: { 'border-color': 'var(--lufa-semantic-interactive-border-error)' },
    },
    {
      comment: 'Disabled, also through a native ancestor, e.g. <fieldset disabled>',
      selector: '.root > .input:disabled + .box',
      properties: {
        '--choice-border-width': 'var(--lufa-semantic-ui-border-width-thin)',
        color: DISABLED_TEXT,
        'background-color': 'var(--lufa-semantic-interactive-background-disabled)',
        'border-color': 'var(--lufa-semantic-interactive-border-disabled)',
      },
    },
    {
      comment: 'Disabled — the thumb is a large shape, so it keeps the quiet color it has when off',
      selector: '.root.switch > .input:disabled + .box',
      properties: { color: 'var(--lufa-semantic-interactive-border-default)' },
    },
    {
      selector: '.input:disabled, .input:disabled ~ .text > .label',
      properties: { cursor: 'var(--lufa-semantic-interactive-cursor-disabled)' },
    },
    {
      selector: '.input:disabled ~ .text > :is(.label, .description)',
      properties: { color: DISABLED_TEXT },
    },
    {
      comment: 'Focus ring (keyboard navigation)',
      selector: '.input:focus-visible + .box',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
      },
    },

    // User preferences
    {
      comment: 'Reduced motion — the thumb moves at once',
      selector: '.switch > .box::before',
      media: '(prefers-reduced-motion: reduce)',
      properties: { transition: 'none' },
    },
    {
      comment: 'Forced colors remove author backgrounds; system colors keep the dot and the thumb visible',
      selector: '.radio > .input:checked + .box::before, .switch > .box::before',
      media: FORCED_COLORS,
      properties: { 'background-color': 'CanvasText' },
    },
    {
      comment: 'Forced colors — the track of a switch is filled when on',
      selector: '.root.switch > .input:checked + .box',
      media: FORCED_COLORS,
      properties: { 'background-color': 'Highlight' },
    },
    {
      selector: '.root.switch > .input:checked + .box::before',
      media: FORCED_COLORS,
      properties: { 'background-color': 'HighlightText' },
    },
    {
      comment: 'Forced colors — disabled',
      selector: '.root > .input:disabled:disabled + .box',
      media: FORCED_COLORS,
      properties: { 'background-color': 'Canvas', color: 'GrayText', 'border-color': 'GrayText' },
    },
    {
      selector: '.root > .input:disabled:disabled + .box::before',
      media: FORCED_COLORS,
      properties: { 'background-color': 'GrayText' },
    },
  ],
};
