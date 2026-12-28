/**
 * Live examples for Accordion component documentation
 * These components are imported and rendered in Accordion.mdx
 */

import React from 'react';

import { Accordion } from '@grasdouble/lufa_design-system';

/**
 * Basic demo showing a single Accordion
 */
export function LiveDemo() {
  return (
    <Accordion summary="How is the component built?">
      Accordion uses the native details and summary elements, so it works without JavaScript.
    </Accordion>
  );
}

/**
 * Indicator demonstrations
 */
export function WithChevronIndicator() {
  return (
    <Accordion summary="Chevron indicator" indicator="chevron">
      The chevron rotates when the item is open.
    </Accordion>
  );
}

/**
 * Exclusive group: items sharing the same name close each other when opened
 */
export function ExclusiveGroup() {
  return (
    <div>
      <Accordion name="faq" summary="What is a design token?">
        A named design decision, such as a color or spacing value.
      </Accordion>
      <Accordion name="faq" summary="What is a theme?">
        A set of token overrides that changes the look of the interface.
      </Accordion>
    </div>
  );
}
