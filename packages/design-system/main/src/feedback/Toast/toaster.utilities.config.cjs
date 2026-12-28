/**
 * Toaster Component - Utilities Generator Config
 *
 * Source of truth for Toaster.module.css.
 * Run `pnpm generate:utilities Toaster` to regenerate the CSS file.
 *
 * The region is a popover, in the top layer. Browsers without the Popover API place it with the same
 * rules, above the page through its z-index: `display` also shows it when it is not open as a popover.
 */

const FOCUS_RING =
  'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)';

module.exports = {
  component: 'Toaster',
  outputFile: 'Toaster.module.css',

  base: {
    display: 'block',
    position: 'fixed',
    'inset-block': 'auto 0',
    'inset-inline': 'auto 0',
    'z-index': 'var(--lufa-semantic-z-index-toast)',
    'box-sizing': 'border-box',
    width: '100%',
    'max-width': 'var(--lufa-component-popover-max-width)',
    'max-height': '100%',
    margin: '0',
    // Leaves room for the shadows, which the scroll container would cut
    padding: 'var(--lufa-semantic-ui-spacing-default)',
    overflow: 'auto',
    border: '0',
    'background-color': 'transparent',
    // The page stays usable around the toasts
    'pointer-events': 'none',
    // The region stays where it is rendered, so it would inherit the text styles of that place that
    // Text does not set
    'line-height': 'var(--lufa-semantic-typography-body-line-height)',
    'letter-spacing': 'normal',
    'white-space': 'normal',
    cursor: 'auto',
  },

  utilities: {},

  custom: {
    list: {
      display: 'flex',
      'flex-direction': 'column',
      gap: 'var(--lufa-semantic-ui-spacing-compact)',
      margin: '0',
      padding: '0',
      'list-style': 'none',
      'pointer-events': 'auto',
    },
    entering: {
      animation:
        'slide-in var(--lufa-semantic-ui-animation-slide-in-duration) var(--lufa-semantic-ui-animation-slide-in-timing)',
    },
    toast: {
      display: 'flex',
      'align-items': 'flex-start',
      gap: 'var(--lufa-semantic-ui-spacing-compact)',
      'box-shadow': 'var(--lufa-semantic-ui-shadow-large)',
      // The action takes the color of the toast, readable on every tone
      '--lufa-semantic-interactive-link-default': 'currentColor',
      '--lufa-semantic-interactive-link-hover': 'currentColor',
    },
    content: {
      display: 'flex',
      flex: '1',
      'flex-direction': 'column',
      'align-items': 'flex-start',
      gap: 'var(--lufa-semantic-ui-spacing-tight)',
      'min-width': '0',
      // Centers the first line on the dismiss button
      'padding-block': 'var(--lufa-semantic-ui-spacing-tight)',
      'overflow-wrap': 'anywhere',
    },
    text: {
      margin: '0',
    },
    title: {
      'font-weight': 'var(--lufa-semantic-typography-font-weight-semibold)',
    },
  },

  // Two classes, to override Alert and Text whatever the order of the stylesheets
  selectors: [
    {
      comment: 'Edge — in high contrast, a toast has the color of the page under it',
      selector: '.toaster .toast',
      properties: { border: 'var(--lufa-semantic-ui-border-width-thin) solid currentColor' },
    },
    {
      comment: 'Text in the color of the tone',
      selector: '.toaster .content',
      properties: { color: 'inherit' },
    },
    {
      comment: 'Focus ring of a toast, inside it because the page around can have any color',
      selector: '.toaster .toast:focus-visible',
      properties: {
        outline: FOCUS_RING,
        'outline-offset': 'calc(-1 * var(--lufa-component-shared-focus-outline-width))',
      },
    },
    {
      comment: 'Reduced motion — a toast appears at once',
      selector: '.entering',
      media: '(prefers-reduced-motion: reduce)',
      properties: { animation: 'none' },
    },
  ],

  keyframes: [
    {
      name: 'slide-in',
      steps: { from: { opacity: '0', translate: '0 var(--lufa-semantic-ui-spacing-default)' } },
    },
  ],
};
