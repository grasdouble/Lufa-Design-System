/**
 * Tooltip Component - Utilities Generator Config
 *
 * Source of truth for Tooltip.module.css.
 * Run `pnpm generate:utilities Tooltip` to regenerate the CSS file.
 */

const { anchoredAreas, anchoredBase } = require('../internal/anchored-surface.config.cjs');

const token = (name) => `var(--lufa-component-tooltip-${name})`;

const BORDER_WIDTH = 'var(--lufa-semantic-ui-border-width-thin)';

module.exports = {
  component: 'Tooltip',
  outputFile: 'Tooltip.module.css',

  base: {
    ...anchoredBase({ offset: token('offset'), maxWidth: token('max-width'), zIndex: token('z-index') }),
    padding: `${token('padding-block')} ${token('padding-inline')}`,
    // Shows the bridge to the trigger; a short text never needs to scroll
    'max-height': 'none',
    overflow: 'visible',
    color: token('text'),
    'font-size': token('font-size'),
    'background-color': token('background'),
    // Transparent, it draws the edge of the tooltip in forced colors
    border: `${BORDER_WIDTH} solid transparent`,
    // A radius larger than the padding would cut the text
    'border-radius': `min(${token('border-radius')}, ${token('padding-inline')})`,
    'box-shadow': token('shadow'),
    animation: `appear ${token('animation-duration')} ${token('animation-timing-function')} both`,
  },

  utilities: {},

  selectors: [
    ...anchoredAreas('.tooltip', ['top', 'bottom'], ['center']),
    {
      comment: 'Closed — also without the popover API, which hides it otherwise',
      selector: '.tooltip:not([data-open])',
      properties: { display: 'none' },
    },
    {
      comment: 'Opened by the pointer, which may only pass over the trigger',
      selector: '.tooltip[data-delayed]',
      properties: { 'animation-delay': token('animation-delay') },
    },
    {
      comment: 'Bridge over the gap, so that the pointer can go from the trigger to the tooltip',
      selector: '.tooltip::before',
      properties: {
        content: '""',
        position: 'absolute',
        'z-index': '-1',
        'inset-block': `calc(-1 * (${token('offset')} + ${BORDER_WIDTH}))`,
        'inset-inline': '0',
      },
    },
    {
      comment: 'Reduced motion — the tooltip does not fade, but still waits for the pointer to stay',
      selector: '.tooltip',
      media: '(prefers-reduced-motion: reduce)',
      properties: { 'animation-duration': '0s' },
    },
  ],

  keyframes: [{ name: 'appear', steps: { from: { visibility: 'hidden', opacity: '0' } } }],
};
