/**
 * Spinner Component - Utilities Generator Config
 *
 * Source of truth for Spinner.module.css, which also draws the loading state of Button.
 * Run `pnpm generate:utilities Spinner` to regenerate the CSS file.
 */

module.exports = {
  component: 'Spinner',
  outputFile: 'Spinner.module.css',

  base: {
    display: 'inline-flex',
    // On the middle of the text next to it, instead of standing on its baseline
    'vertical-align': 'middle',
    // Holds the hidden label, which would otherwise extend the scroll area of an ancestor
    position: 'relative',
  },

  utilities: {},

  selectors: [
    {
      comment: 'Glyph — one turn at a constant speed',
      selector: '.glyph > svg',
      properties: { animation: 'spin var(--lufa-semantic-ui-animation-spin-duration) linear infinite' },
    },
    {
      comment: 'Reduced motion — the glyph stays visible, without turning',
      selector: '.glyph > svg',
      media: '(prefers-reduced-motion: reduce)',
      properties: { animation: 'none' },
    },
  ],

  keyframes: [
    {
      name: 'spin',
      steps: {
        from: { transform: 'rotate(0deg)' },
        to: { transform: 'rotate(360deg)' },
      },
    },
  ],
};
