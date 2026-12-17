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

/**
 * Uniform integer in [min, max] inclusive. Uses rejection sampling so ranges
 * that do not divide 2^32 carry no modulo bias. Throws a RangeError for
 * non-integer bounds or an empty/inverted range (e.g. picking from an empty
 * pool) instead of quietly returning NaN.
 */
export function secureRandomInt(min, max) {
  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    throw new RangeError(`secureRandomInt needs integer bounds, got ${min}..${max}`);
  }
  const range = max - min + 1;
  if (range < 1 || range > UINT32_RANGE) {
    throw new RangeError(`secureRandomInt range ${min}..${max} is empty or wider than 2^32`);
  }
  // Largest multiple of `range` that fits in 2^32; draws at or above it would
  // over-weight the low end, so draw again (worst case: under half the time).
  const limit = UINT32_RANGE - (UINT32_RANGE % range);
  let x = randomUint32();
  while (x >= limit) x = randomUint32();
  return min + (x % range);
}
