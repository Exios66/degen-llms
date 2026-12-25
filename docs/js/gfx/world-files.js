/**
 * Where the files of the traced rooms lie. It stands here, two folders below docs/, because the published site puts all code into site/js/:
 * only from this depth does the same relative address fit both (scripts/build-site-bundles.sh).
 */
export const WORLD = new URL("../../assets/world/", import.meta.url);
