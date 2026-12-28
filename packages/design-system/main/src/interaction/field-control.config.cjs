/**
 * Shared styles of the text-like form controls: Input, Textarea and Select.
 *
 * Not a component config: each control spreads what it needs in its own `.utilities.config.cjs`,
 * so the three keep one look and one set of `component.input.*` tokens.
 */

const SIZES = ['sm', 'md', 'lg'];

const disabledStyles = (textColor = 'var(--lufa-component-input-text-disabled)') => ({
  'background-color': 'var(--lufa-component-input-background-disabled)',
  color: textColor,
  'border-color': 'var(--lufa-component-input-border-disabled)',
  cursor: 'var(--lufa-component-input-state-disabled-cursor)',
});

const base = {
  display: 'inline-block',
  'box-sizing': 'border-box',
  width: '100%',
  'padding-block': 'var(--lufa-component-input-padding-md-block)',
  'padding-inline': 'var(--lufa-component-input-padding-md-inline)',
  'font-family': 'var(--lufa-component-input-font-family)',
  'font-weight': 'var(--lufa-component-input-font-weight)',
  'font-size': 'var(--lufa-component-input-font-size-md)',
  'line-height': 'var(--lufa-component-input-line-height)',
  color: 'var(--lufa-component-input-text-default)',
  'background-color': 'var(--lufa-component-input-background-default)',
  border: 'var(--lufa-component-input-border-width) solid var(--lufa-component-input-border-default)',
  'border-radius': 'var(--lufa-component-input-border-radius)',
  transition:
    'border-color var(--lufa-semantic-ui-transition-duration-fast), box-shadow var(--lufa-semantic-ui-transition-duration-fast)',
  outline: 'none',
};

const utilities = {
  size: {
    property: ['min-height', 'padding-block', 'padding-inline', 'font-size'],
    values: Object.fromEntries(
      SIZES.map((size) => [
        size,
        [
          `var(--lufa-component-input-height-${size})`,
          `var(--lufa-component-input-padding-${size}-block)`,
          `var(--lufa-component-input-padding-${size}-inline)`,
          `var(--lufa-component-input-font-size-${size})`,
        ],
      ])
    ),
  },
  error: {
    property: ['border-color', 'background-color'],
    values: {
      true: ['var(--lufa-component-input-border-error)', 'var(--lufa-component-input-background-error)'],
    },
  },
};

/** States every control has. `disabledTextColor` replaces the disabled text token of Input. */
const stateSelectors = (control, { disabledTextColor } = {}) => [
  {
    comment: 'Disabled through a native ancestor, e.g. <fieldset disabled>',
    selector: `${control}:disabled`,
    properties: disabledStyles(disabledTextColor),
  },
  {
    comment: 'Placeholder text color',
    selector: `${control}::placeholder`,
    properties: {
      color: 'var(--lufa-component-input-text-placeholder)',
    },
  },
  {
    comment: 'Focus ring (keyboard navigation)',
    selector: `${control}:focus-visible`,
    properties: {
      'border-color': 'var(--lufa-component-input-border-focus)',
      outline: 'var(--lufa-component-input-focus-outline)',
      'box-shadow': 'var(--lufa-component-input-focus-shadow)',
    },
  },
  {
    comment: 'Error + Focus — red focus ring',
    selector: `${control}.error:focus-visible`,
    properties: {
      'border-color': 'var(--lufa-component-input-focus-error-border)',
      'box-shadow': 'var(--lufa-component-input-focus-error-shadow)',
    },
  },
];

/** States Input does not have: hover, an invalid cue other than color, and reduced motion. */
const extendedStateSelectors = (control) => [
  {
    comment: 'Hover',
    selector: `${control}:hover:not(:disabled):not(:focus-visible):not(.error)`,
    properties: {
      'border-color': 'var(--lufa-component-input-border-hover)',
    },
  },
  {
    comment: 'Invalid — a second line inside the border, so that color is not the only cue',
    selector: `${control}.error:not(:disabled):not(:focus-visible)`,
    properties: {
      outline: 'var(--lufa-component-input-border-width) solid var(--lufa-component-input-border-error)',
      'outline-offset': 'calc(-2 * var(--lufa-component-input-border-width))',
    },
  },
  {
    comment: 'Reduced motion — no state transition',
    selector: control,
    media: '(prefers-reduced-motion: reduce)',
    properties: {
      transition: 'none',
    },
  },
];

module.exports = { SIZES, base, disabledStyles, extendedStateSelectors, stateSelectors, utilities };
