/**
 * Link Component - Utility Classes Configuration
 *
 * This configuration defines all utility classes that will be generated
 * for the Link component. The script `generate-utilities.cjs` reads this
 * file and generates Link.module.css automatically.
 *
 * Architecture: Two-dimensional design
 * - VARIANT: Visual style approach (underline, plain)
 * - COLOR:   Semantic text color (same values as Text component)
 *
 * @see packages/design-system/main/scripts/generate-utilities.cjs
 */

module.exports = {
  component: 'Link',
  outputFile: 'Link.module.css',

  // Base CSS for the component (non-utility fundamental styles)
  base: {
    display: 'inline',
    cursor: 'pointer',
    'font-family': 'inherit',
    'font-size': 'inherit',
    'font-weight': 'inherit',
    'text-underline-offset': 'var(--lufa-semantic-ui-border-width-medium)',
    transition:
      'color var(--lufa-semantic-ui-transition-duration-fast) var(--lufa-semantic-ui-transition-timing-function-default)',
  },

  utilities: {
    // ==========================================
    // VARIANT - Visual Style (2 values)
    // ==========================================
    variant: {
      property: ['text-decoration-line', 'text-decoration-thickness'],
      values: {
        underline: ['underline', 'var(--lufa-semantic-ui-border-width-thin)'],
        plain: ['none', 'auto'],
      },
    },

    // ==========================================
    // COLOR - Link Color (4 values)
    // ==========================================
    color: {
      property: 'color',
      values: {
        primary: '--lufa-semantic-interactive-link-default',
        secondary: '--lufa-semantic-ui-text-secondary',
        tertiary: '--lufa-semantic-ui-text-tertiary',
        inverse: '--lufa-semantic-ui-background-on-primary',
      },
    },
  },

  // ==========================================
  // STANDALONE SELECTORS - Hover and Focus states
  // ==========================================
  selectors: [
    {
      comment: 'Native button reset',
      selector: 'button.link',
      properties: {
        appearance: 'none',
        background: 'transparent',
        border: '0',
        'border-radius': '0',
        padding: '0',
        margin: '0',
        'line-height': 'inherit',
        'text-align': 'inherit',
      },
    },
    {
      comment: 'Disabled native buttons remain unavailable without hover feedback',
      selector: 'button.link:disabled',
      properties: {
        cursor: 'var(--lufa-semantic-interactive-cursor-disabled)',
        opacity: 'var(--lufa-semantic-interactive-opacity-disabled)',
      },
    },
    {
      comment: 'Primary color - darken on hover',
      selector: '.link.color-primary:hover:not(:disabled)',
      properties: {
        color: 'var(--lufa-semantic-interactive-link-hover)',
      },
    },
    {
      comment: 'Underline variant - the line thickens on hover and keyboard focus',
      selector: '.link.variant-underline:is(:hover, :focus-visible):not(:disabled)',
      properties: {
        'text-decoration-thickness': 'var(--lufa-semantic-ui-border-width-medium)',
      },
    },
    {
      comment: 'Accessible focus ring (matches Button pattern)',
      selector: '.link:focus-visible',
      properties: {
        outline:
          'var(--lufa-component-shared-focus-outline-width) solid var(--lufa-component-shared-focus-outline-color)',
        'outline-offset': 'var(--lufa-component-shared-focus-outline-offset)',
        'border-radius': 'var(--lufa-semantic-ui-border-radius-small)',
      },
    },
    {
      comment: 'Inverse links sit on a primary fill, where the default ring color would disappear',
      selector: '.link.color-inverse:focus-visible',
      properties: {
        'outline-color': 'currentColor',
      },
    },
    {
      comment: 'Respect the preference for reduced motion',
      media: '(prefers-reduced-motion: reduce)',
      selector: '.link',
      properties: { transition: 'none' },
    },
  ],
};
