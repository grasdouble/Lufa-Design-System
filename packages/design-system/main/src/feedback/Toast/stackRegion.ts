/** Regions of the toasters of the page. Each is above the ones added before it. */
const regions = new Set<HTMLElement>();

function placeRegions() {
  let offset = 0;
  for (const region of regions) {
    region.style.insetBlockEnd = `${offset}px`;
    offset += region.offsetHeight;
  }
}

/** Keeps the region of a toaster from covering those of the other stores. Returns a function that removes it. */
export function stackRegion(region: HTMLElement): () => void {
  regions.add(region);
  // Also runs once at the start, before the region is painted.
  const observer = new ResizeObserver(placeRegions);
  observer.observe(region);

  return () => {
    observer.disconnect();
    regions.delete(region);
    placeRegions();
  };
}
