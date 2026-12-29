/** A page number, or a gap where pages are left out. */
export type Slot = number | 'start-gap' | 'end-gap';

/** Up to this count, every page is shown. Beyond, as many places are always used, so that the steps hardly move. */
const SLOT_COUNT = 7;

/** Pages in a row at either end: all the places but the gap and the page at the other end. */
const EDGE_COUNT = SLOT_COUNT - 2;

const range = (first: number, last: number) =>
  Array.from({ length: Math.max(last - first + 1, 0) }, (_, index) => first + index);

/** The first page, the last one, and those around the current one, in order. */
export function getSlots(page: number, pageCount: number): Slot[] {
  if (pageCount <= SLOT_COUNT) return range(1, pageCount);
  if (page < EDGE_COUNT) return [...range(1, EDGE_COUNT), 'end-gap', pageCount];
  if (page > pageCount - EDGE_COUNT + 1) return [1, 'start-gap', ...range(pageCount - EDGE_COUNT + 1, pageCount)];
  return [1, 'start-gap', ...range(page - 1, page + 1), 'end-gap', pageCount];
}
