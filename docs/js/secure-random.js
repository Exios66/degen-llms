/**
 * Browser CSPRNG helpers (crypto.getRandomValues). Every roll that decides an
 * outcome or moves chips goes through here instead of Math.random; the
 * remaining Math.random calls in docs/js are cosmetic (particle jitter,
 * screen shake, quip/dealer flavor picks, message ids).
 *
 * Dependency-free on purpose so leaf modules (arcade cabinets, club, bar)
 * can import it without pulling core.js and its session graph.
 */

const UINT32_RANGE = 0x1_0000_0000;

function randomUint32() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0];
}

/** Uniform float in [0, 1) — a drop-in for Math.random. */
export function secureRandom() {
  return randomUint32() / UINT32_RANGE;
}

/** Uniform integer in [min, max] inclusive. */
export function secureRandomInt(min, max) {
  const range = max - min + 1;
  return min + (randomUint32() % range);
}
