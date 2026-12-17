// Run with: node --experimental-default-type=module scripts/test-secure-random-regressions.mjs
import assert from "node:assert/strict";
import { secureRandom, secureRandomInt } from "../docs/js/secure-random.js";

let cases = 0;
const test = (name, run) => {
  run();
  cases += 1;
  console.log(`PASS ${name}`);
};

/** Feed getRandomValues a fixed sequence of uint32 draws for one callback. */
function withDraws(draws, run) {
  const real = globalThis.crypto.getRandomValues;
  let index = 0;
  globalThis.crypto.getRandomValues = (buf) => {
    assert.ok(index < draws.length, "ran out of scripted draws");
    buf[0] = draws[index++];
    return buf;
  };
  try {
    return { value: run(), used: index };
  } finally {
    globalThis.crypto.getRandomValues = real;
  }
}

test("secureRandomInt stays inside its inclusive bounds", () => {
  const seen = new Set();
  for (let i = 0; i < 5_000; i += 1) {
    const n = secureRandomInt(1, 6);
    assert.ok(Number.isInteger(n) && n >= 1 && n <= 6, `die roll ${n}`);
    seen.add(n);
  }
  assert.equal(seen.size, 6, "every face of a d6 shows up");
  for (let i = 0; i < 1_000; i += 1) {
    const n = secureRandomInt(-5, 5);
    assert.ok(n >= -5 && n <= 5, `signed roll ${n}`);
  }
  assert.equal(secureRandomInt(7, 7), 7, "a one-value range returns that value");
  for (let i = 0; i < 1_000; i += 1) {
    const f = secureRandom();
    assert.ok(f >= 0 && f < 1, `float ${f}`);
  }
});

test("secureRandomInt redraws the biased tail instead of folding it with modulo", () => {
  // range 3: limit = 2^32 - (2^32 % 3) = 4294967295, so the top draw is rejected.
  const top = 0xffff_ffff;
  const { value, used } = withDraws([top, 4], () => secureRandomInt(0, 2));
  assert.equal(used, 2, "the out-of-limit draw was thrown away");
  assert.equal(value, 1, "the second draw decides (4 % 3)");

  // A power-of-two range has no biased tail, so the first draw always counts.
  const pow2 = withDraws([top], () => secureRandomInt(0, 15));
  assert.equal(pow2.used, 1);
  assert.equal(pow2.value, 15);
});

test("secureRandomInt rejects empty, inverted, and non-integer ranges", () => {
  assert.throws(() => secureRandomInt(0, -1), RangeError, "empty pool (length - 1 = -1)");
  assert.throws(() => secureRandomInt(10, 1), RangeError, "inverted range");
  assert.throws(() => secureRandomInt(0, 2.5), RangeError, "fractional bound");
  assert.throws(() => secureRandomInt(0, Number.NaN), RangeError, "NaN bound");
  assert.throws(() => secureRandomInt(undefined, 3), RangeError, "missing bound");
  assert.throws(() => secureRandomInt(0, 2 ** 32), RangeError, "wider than 2^32");
  assert.doesNotThrow(() => secureRandomInt(0, 2 ** 32 - 1), "exactly 2^32 values is allowed");
});

console.log(`${cases} secure-random regression cases passed.`);
