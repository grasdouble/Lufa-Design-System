/**
 * Modal Component - Utilities Generator Config
 *
 * Source of truth for Modal.module.css.
 * Run `pnpm generate:utilities Modal` to regenerate the CSS file.
 *
 * The dialog covers the viewport: it is both the backdrop and the scroll container of the panel.
 * `::backdrop` is not used, because older browsers do not let it inherit the tokens.
 */

const { TEXT_RESET } = require('../internal/anchored-surface.config.cjs');

const token = (name) => `var(--lufa-component-modal-${name})`;

const TIMING = token('animation-timing-function');
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

module.exports = {
  component: 'Modal',
  outputFile: 'Modal.module.css',

  base: {
    ...TEXT_RESET,
    position: 'fixed',
    inset: '0',
    'box-sizing': 'border-box',
    width: 'auto',
    height: 'auto',
    'max-width': 'none',
    'max-height': 'none',
    margin: '0',
    padding: 'var(--lufa-semantic-ui-spacing-default)',
    overflow: 'auto',
    'overscroll-behavior': 'contain',
    border: '0',
    'background-color': token('backdrop-background'),
    '-webkit-backdrop-filter': token('backdrop-blur'),
    'backdrop-filter': token('backdrop-blur'),
    animation: `fade-in ${token('animation-duration-enter')} ${TIMING}`,
  },

  utilities: {
    size: {
      property: 'max-width',
      values: {
        sm: token('content-max-width-sm'),
        md: token('content-max-width-md'),
        lg: token('content-max-width-lg'),
        xl: token('content-max-width-xl'),
      },
    },
  },

  custom: {
    panel: {
      position: 'relative',
      'box-sizing': 'border-box',
      width: '100%',
      'overflow-wrap': 'break-word',
      'background-color': token('content-background'),
      // Transparent, it draws the edge of the panel in forced colors
      border: 'var(--lufa-semantic-ui-border-width-thin) solid transparent',
      // A radius larger than the padding would cut the content
      'border-radius': `min(${token('content-border-radius')}, ${token('content-padding')})`,
      'box-shadow': token('content-shadow'),
      animation: `rise ${token('animation-duration-enter')} ${TIMING}`,
    },
    header: {
      display: 'flex',
      'align-items': 'flex-start',
      gap: 'var(--lufa-semantic-ui-spacing-default)',
      padding: token('header-padding'),
      'border-bottom': `var(--lufa-semantic-ui-border-width-thin) solid ${token('header-border')}`,
    },
    title: {
      flex: '1',
      'min-width': '0',
      margin: '0',
    },
    close: {
      'margin-inline-start': 'auto',
    },
    body: {
      padding: token('content-padding'),
    },
    description: {
      margin: '0',
      'padding-block-end': 'var(--lufa-semantic-ui-spacing-default)',
    },
    footer: {
      display: 'flex',
      'flex-wrap': 'wrap',
      'justify-content': 'flex-end',
      gap: 'var(--lufa-semantic-ui-spacing-compact)',
      padding: token('footer-padding'),
      'border-top': `var(--lufa-semantic-ui-border-width-thin) solid ${token('footer-border')}`,
    },
  },

  selectors: [
    {
      comment: 'Centers the panel; a panel taller than the viewport starts at the top and scrolls',
      selector: '.modal[open]:not([hidden])',
      properties: {
        display: 'grid',
        'grid-template-columns': 'minmax(0, 1fr)',
        'place-items': 'center',
      },
    },
    {
      comment: 'Hidden title — the close button stands alone, without a separator',
      selector: '.header.bare',
      properties: { 'padding-block-end': '0', 'border-bottom': '0' },
    },
    {
      comment: 'Some browsers make the dialog a tab stop; a ring around the viewport would be out of sight',
      selector: '.modal:focus-visible',
      properties: { outline: 'none' },
    },
    {
      comment: 'Focus ring of the title, which receives the focus when the modal opens, and of the dialog',
      selector: '.title:focus-visible, .modal:focus-visible > .panel',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
      },
    },
    {
      comment: 'Closing — the end state is kept until the dialog is removed',
      selector: ".modal[data-state='closing']",
      properties: {
        animation: `fade-out ${token('animation-duration-exit')} ${TIMING} forwards`,
        'pointer-events': 'none',
      },
    },
    {
      comment: 'Reduced motion — the modal appears and goes away at once',
      selector: '.modal[data-state], .panel',
      media: REDUCED_MOTION,
      properties: { animation: 'none' },
    },
  ],

  keyframes: [
    { name: 'fade-in', steps: { from: { opacity: '0' } } },
    { name: 'fade-out', steps: { to: { opacity: '0' } } },
    { name: 'rise', steps: { from: { translate: '0 var(--lufa-semantic-ui-spacing-compact)' } } },
  ],
};
