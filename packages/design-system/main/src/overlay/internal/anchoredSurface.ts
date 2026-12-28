/**
 * The popover API puts a surface in the top layer, above everything and never clipped. Without it, the
 * surface has a fixed position and a z-index, so an ancestor with a transform can still move or clip it.
 */
export const hasPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

let hasAnchorPositioning: boolean | undefined;

/**
 * Whether the browser itself keeps a surface next to its trigger, with the `position-area` of its
 * stylesheet. Otherwise a script does the same.
 *
 * Tried on a sample, because some browsers know the property but misplace the surface: Firefox 153
 * ignores the transforms around the trigger, and right-to-left text; Chrome 129 needs an anchor name.
 */
function canPlace(): boolean {
  if (!hasPopover || !CSS.supports('position-area', 'self-block-end')) return false;
  const box = document.createElement('div');
  box.dir = 'rtl';
  box.style.cssText = 'position:fixed;top:0;left:0;transform:translate(9px,9px);visibility:hidden';
  const trigger = box.appendChild(document.createElement('div'));
  trigger.style.cssText = 'width:9px;height:9px';
  const surface = box.appendChild(document.createElement('div'));
  surface.popover = 'manual';
  surface.style.cssText =
    'inset:auto;box-sizing:border-box;width:12px;height:9px;margin:0;border:0;padding:0;position-area:self-block-end span-self-inline-end';
  document.body.append(box);
  surface.showPopover({ source: trigger });
  const [expected, actual] = [trigger.getBoundingClientRect(), surface.getBoundingClientRect()];
  box.remove();
  return Math.abs(actual.top - expected.bottom) < 1 && Math.abs(actual.right - expected.right) < 1;
}

/**
 * Whether the trigger stays in place when the page scrolls. Safari 26 would then move its surface with
 * the page. The page does not scroll behind a modal dialog, so the search stops there.
 */
function isFixed(trigger: HTMLElement): boolean {
  let element: HTMLElement | null = trigger;
  while (element && !element.matches('dialog:modal')) {
    if (getComputedStyle(element).position === 'fixed') return true;
    element = element.parentElement;
  }
  return false;
}

export const isShown = (surface: HTMLElement): boolean =>
  hasPopover ? surface.matches(':popover-open') : surface.isConnected;

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

/** Reads the side and the alignment from `data-placement` and `data-align`, like the stylesheet. */
function place(surface: HTMLElement, trigger: HTMLElement): void {
  const { placement, align } = surface.dataset;
  const { direction, marginTop } = getComputedStyle(surface);
  const { clientWidth, clientHeight } = document.documentElement;
  const anchor = trigger.getBoundingClientRect();
  const { width, height } = surface.getBoundingClientRect();

  // The vertical margins are the distance to the trigger and to the edge of the viewport.
  const outerHeight = height + 2 * parseFloat(marginTop);
  const fitsAbove = anchor.top >= outerHeight;
  const fitsBelow = clientHeight - anchor.bottom >= outerHeight;
  const isAbove = placement === 'top' ? fitsAbove || !fitsBelow : fitsAbove && !fitsBelow;
  const top = isAbove ? anchor.top - outerHeight : anchor.bottom;

  const isAlignedLeft = (align === 'start') === (direction === 'ltr');
  let left = isAlignedLeft ? anchor.left : anchor.right - width;
  if (align === 'center') left = anchor.left + (anchor.width - width) / 2;

  surface.style.top = `${clamp(top, clientHeight - outerHeight)}px`;
  surface.style.left = `${clamp(left, clientWidth - width)}px`;
}

/** Shows a popover. The browser can refuse, for now or for good: `isShown` tells. */
export function tryToShow(surface: HTMLElement, source?: HTMLElement): void {
  try {
    if (hasPopover) surface.showPopover({ source });
  } catch (error) {
    // While the browser closes a popover, until the focus is back on its trigger, it refuses to show another
    // one: a script asked for it from a focus event. It also refuses a surface that is not in the document.
    if (!(error instanceof DOMException && error.name === 'InvalidStateError')) throw error;
  }
}

/**
 * Shows a surface next to its trigger, and keeps it there. Returns a function that hides it.
 * The browser can refuse to show it, as for `tryToShow`.
 */
export function showAnchored(surface: HTMLElement, trigger: HTMLElement): () => void {
  tryToShow(surface, trigger);
  if (!isShown(surface)) return () => undefined;
  // Not before: the browser would refuse the sample for the same reason.
  hasAnchorPositioning ??= canPlace();
  const hide = () => {
    if (hasPopover && isShown(surface)) surface.hidePopover();
  };
  if (hasAnchorPositioning && !isFixed(trigger)) return hide;

  // Instead of the area and its alternatives, which would move `top` and `left`.
  surface.style.setProperty('position-area', 'none');
  surface.style.setProperty('position-try', 'none');
  let frame = 0;
  const update = () => {
    place(surface, trigger);
    // Again after the next frame: a trigger in another popover moves with it, which Chrome does later.
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => place(surface, trigger));
    });
  };
  update();
  // Captured, because the scroll event of a container does not bubble.
  document.addEventListener('scroll', update, { capture: true, passive: true });
  window.addEventListener('resize', update);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('scroll', update, { capture: true });
    window.removeEventListener('resize', update);
    hide();
  };
}
