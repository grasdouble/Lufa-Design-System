const scrolls = (element: Element) => getComputedStyle(element).overflowY !== 'visible';

/**
 * Stops the page from scrolling, without moving its content when its scrollbar goes away.
 * Returns a function that restores the styles the page had.
 */
export function lockScroll(): () => void {
  const { documentElement: root, body } = document;
  // The viewport takes the overflow of the body when the root has none. Locking the root would then
  // give it back to the body, which would start again from its top.
  const scroller = !scrolls(root) && scrolls(body) ? body : root;
  const { overflowX, overflowY } = scroller.style;
  const { paddingRight } = root.style;

  const width = root.offsetWidth;
  scroller.style.overflow = 'hidden';
  const scrollbarWidth = root.offsetWidth - width;
  if (scrollbarWidth > 0) {
    root.style.paddingRight = `calc(${getComputedStyle(root).paddingRight} + ${scrollbarWidth}px)`;
  }

  return () => {
    Object.assign(scroller.style, { overflowX, overflowY });
    root.style.paddingRight = paddingRight;
  };
}
