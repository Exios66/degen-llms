/**
 * Stills of the food, drinks and bottles, taken by scripts/capture-table-stills.cjs.
 * Each picture has a clear ground with the shadow its model leaves on the table.
 */
const ROOT = new URL("../../assets/venues/table/", import.meta.url);

export const stillUrl = (id) => new URL(`${id}.webp`, ROOT).href;

/** Quarters come off a plate or out of a glass; the four pictures after the first share a sheet. */
export const QUARTERS = 4;

/**
 * @param {string} id
 * @param {number} left how many quarters are still there
 */
export function tableStill(id, left = QUARTERS) {
  if (left >= QUARTERS) return `<img class="table-still" src="${stillUrl(id)}" alt="" draggable="false">`;
  return `<span class="table-still table-still--left" data-left="${left}" style="background-image:url('${stillUrl(`${id}-left`)}')" aria-hidden="true"></span>`;
}

const ready = new Map();
/** Fetch a picture ahead of the moment it is needed. */
export function preloadStill(id) {
  if (!ready.has(id)) {
    const image = new Image();
    image.src = stillUrl(id);
    ready.set(id, image);
  }
  return ready.get(id);
}
