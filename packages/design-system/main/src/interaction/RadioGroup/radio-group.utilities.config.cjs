/**
 * RadioGroup Component - Utilities Generator Config
 *
 * Source of truth for RadioGroup.module.css. The radios use the styles of ChoiceControl.
 * Run `pnpm generate:utilities RadioGroup` to regenerate the CSS file.
 */

module.exports = {
  component: 'RadioGroup',
  outputFile: 'RadioGroup.module.css',

  utilities: {
    orientation: {
      property: ['flex-direction', 'flex-wrap'],
      values: {
        vertical: ['column', 'nowrap'],
        horizontal: ['row', 'wrap'],
      },
    },
  },

  custom: {
    // Removes the box a browser draws around a fieldset, and its refusal to shrink
    group: {
      'min-inline-size': '0',
      margin: '0',
      padding: '0',
      border: '0',
    },
    legend: {
      padding: '0',
    },
    feedback: {
      'padding-block-end': 'var(--lufa-component-form-field-gap)',
    },
    options: {
      display: 'flex',
      'row-gap': 'var(--lufa-component-form-field-gap)',
      'column-gap': 'var(--lufa-semantic-ui-spacing-comfortable)',
    },
  },
};
