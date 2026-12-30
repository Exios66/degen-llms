/** Turning model chances into posted prices, shared by the sports book and fight night. */

export const LINE_VIG = 1.0476; // both sides of a fair coin at -110
export const PROP_VIG = 1.06;
export const METHOD_VIG = 1.1;
export const ROUND_VIG = 1.16;
export const FIELD_VIG = 1.2;

/** Implied probability to posted odds, in the steps a book uses. */
export function americanOdds(implied) {
  const q = Math.min(0.98, Math.max(0.004, implied));
  const raw = q >= 0.5 ? (-100 * q) / (1 - q) : (100 * (1 - q)) / q;
  const size = Math.abs(raw);
  const step = size < 300 ? 5 : size < 1000 ? 10 : size < 3000 ? 50 : 100;
  const odds = Math.round(size / step) * step;
  if (odds <= 100) return 100;
  return raw < 0 ? -odds : odds;
}

export const impliedProbability = (odds) => (odds > 0 ? 100 / (100 + odds) : -odds / (100 - odds));

export const decimalOdds = (odds) => 1 + (odds > 0 ? odds / 100 : 100 / -odds);

/** A price with the house's cut taken out, given the prices of every other outcome. */
export function fairChance(odds, ...others) {
  const mine = impliedProbability(odds);
  return mine / others.reduce((sum, other) => sum + impliedProbability(other), mine);
}

export const twoWay = (p, vig = LINE_VIG) => [americanOdds(p * vig), americanOdds((1 - p) * vig)];

export const bookOf = (chances, vig) => Object.fromEntries(Object.entries(chances).map(([key, p]) => [key, americanOdds(p * vig)]));

/** The line closest to a coin flip, with its chance once pushes are refunded. */
export function bestLine(options, chance) {
  let best = null;
  for (const line of options) {
    const p = chance(line);
    const off = Math.abs(p - 0.5);
    if (!best || off < best.off || (off === best.off && Math.abs(line) < Math.abs(best.line))) best = { line, p, off };
  }
  return best;
}

export function yesNo(id, stat, line, label, p) {
  const [yesOdds, noOdds] = twoWay(p, PROP_VIG);
  return { id, stat, line, label, yesOdds, noOdds };
}

/** Draw one of [value, chance] pairs. */
export function draw(options, rng) {
  let roll = rng();
  for (const [value, p] of options) {
    roll -= p;
    if (roll < 0) return value;
  }
  return options.at(-1)[0];
}

export const add = (map, key, p) => map.set(key, (map.get(key) ?? 0) + p);

const JSON_CACHE = new Map();

/** Fetch a data file once and share it; a failed load can be tried again. */
export function loadData(name) {
  if (!JSON_CACHE.has(name)) {
    const load = fetch(new URL(`../data/${name}`, import.meta.url).href).then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${name}: ${res.status}`);
      return res.json();
    });
    load.catch(() => JSON_CACHE.delete(name));
    JSON_CACHE.set(name, load);
  }
  return JSON_CACHE.get(name);
}
