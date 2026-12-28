/**
 * Styles shared by the overlays, for their own generator configs:
 * - `TEXT_RESET`: an overlay stays where it is rendered, so it would inherit the text styles of that place;
 * - `anchoredBase` and `anchoredAreas`: a surface next to its trigger, for Tooltip, Popover and DropdownMenu.
 *
 * Where the browser has no anchor positioning, `anchoredSurface.ts` places the surface instead.
 */

const TEXT_RESET = {
  color: 'var(--lufa-semantic-ui-text-primary)',
  'font-size': 'var(--lufa-semantic-typography-body-default)',
  'font-weight': 'var(--lufa-semantic-typography-font-weight-normal)',
  'line-height': 'var(--lufa-semantic-typography-body-line-height)',
  'letter-spacing': 'normal',
  'text-align': 'start',
  'text-transform': 'none',
  'white-space': 'normal',
  cursor: 'auto',
};

/** Free space on both sides of a surface that is as large as the viewport. */
const VIEWPORT_MARGIN = 'var(--lufa-semantic-ui-spacing-compact)';

/** Name of the last position to try: over the trigger. */
const OVER_TRIGGER = '--over-trigger';

/** The margin is the distance to the trigger, whatever the side the browser chooses. */
const anchoredBase = ({ offset, maxWidth, zIndex }) => ({
  ...TEXT_RESET,
  position: 'fixed',
  inset: 'auto',
  'z-index': zIndex, // Only without the top layer
  'box-sizing': 'border-box',
  // Not narrower next to an edge of the viewport: the browser tries the other sides instead
  width: 'max-content',
  'max-width': `min(${maxWidth}, 100vw - 2 * ${VIEWPORT_MARGIN})`,
  'max-height': `calc(100dvh - 2 * ${offset})`,
  margin: `${offset} 0`,
  overflow: 'auto',
  'overscroll-behavior': 'contain',
  'overflow-wrap': 'break-word',
  'position-anchor': 'auto',
  'position-try-fallbacks': `flip-block, flip-inline, flip-block flip-inline, ${OVER_TRIGGER}`,
});

/** Follows the direction of the surface itself (`self-`), which can differ from the one of the page. */
const SIDES = { top: 'self-block-start', bottom: 'self-block-end' };
const SPANS = { start: 'span-self-inline-end', center: 'span-all', end: 'span-self-inline-start' };

const anchoredAreas = (selector, placements, aligns) => [
  ...placements.flatMap((placement) =>
    aligns.map((align) => ({
      selector: `${selector}[data-placement='${placement}'][data-align='${align}']`,
      properties: { 'position-area': `${SIDES[placement]} ${SPANS[align]}` },
    }))
  ),
  {
    comment: 'Too high for both sides — in the viewport, because the areas go on to the end of the page',
    selector: `@position-try ${OVER_TRIGGER}`,
    properties: {
      'position-area': 'none',
      inset: '0',
      'align-self': 'anchor-center',
      'justify-self': 'anchor-center',
    },
  },
];

module.exports = { TEXT_RESET, anchoredBase, anchoredAreas };
