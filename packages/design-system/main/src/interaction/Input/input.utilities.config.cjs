/**
 * Input Component - Utilities Generator Config
 *
 * Source of truth for Input.module.css, with the styles shared in `field-control.config.cjs`.
 * Run `pnpm generate:utilities Input` to regenerate the CSS file.
 */

const field = require('../field-control.config.cjs');

const disabled = field.disabledStyles();

module.exports = {
  component: 'Input',
  outputFile: 'Input.module.css',

  base: field.base,

  utilities: {
    ...field.utilities,
    disabled: {
      property: Object.keys(disabled),
      values: {
        true: Object.values(disabled),
      },
    },
    fullWidth: {
      property: ['width', 'display'],
      values: {
        true: ['100%', 'block'],
      },
    },
  },

  selectors: field.stateSelectors('.input'),
};
