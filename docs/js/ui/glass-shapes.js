/**
 * The shape of every glass in the resort, shared by the stills studio
 * (scripts/table/) and the pour-your-own painter (pour-art.js).
 *
 * Profiles are [radius, height] pairs from the middle out and up. One unit is
 * about four centimetres. `brim` is the height a full drink reaches, `base` the
 * inside bottom.
 */

/** How the camera sees a drink: looking down by `tilt`, `unit` parts of the picture's width to one unit, standing on `floor`. */
export const DRINK_VIEW = { width: 400, height: 500, tilt: 0.21, unit: 100, floor: 456 };

/** The tipped bottles, at the same scale. `mouths` are where the drink leaves each kind, in the picture. */
export const POUR_VIEW = { width: 440, height: 300, tilt: 0.21, unit: 100, floor: 214, mouths: { bottle: [60, 215], fizz: [70, 230], carafe: [82, 252] } };

export const GLASSES = {
  rocks: { inside: [[0, 0.34], [0.76, 0.34], [0.83, 0.42], [0.92, 2.15]], outside: [[0, 0], [0.8, 0], [0.88, 0.07], [0.99, 2.15]], base: 0.34, brim: 1.62 },
  highball: { inside: [[0, 0.24], [0.52, 0.24], [0.58, 0.32], [0.66, 3.45]], outside: [[0, 0], [0.56, 0], [0.63, 0.07], [0.72, 3.45]], base: 0.24, brim: 3 },
  shot: { inside: [[0, 0.3], [0.32, 0.3], [0.37, 0.38], [0.49, 1.5]], outside: [[0, 0], [0.36, 0], [0.42, 0.06], [0.55, 1.5]], base: 0.3, brim: 1.3 },
  flute: { inside: [[0, 1.5], [0.08, 1.54], [0.27, 1.85], [0.4, 2.45], [0.43, 3.05], [0.37, 3.9]], stem: 1.46, foot: 0.7, base: 1.5, brim: 3.5 },
  wine: { inside: [[0, 1.42], [0.3, 1.46], [0.68, 1.7], [0.91, 2.15], [0.94, 2.6], [0.8, 3.5]], stem: 1.36, foot: 0.8, base: 1.42, brim: 3 },
  coupe: { inside: [[0, 1.98], [0.5, 2.03], [0.94, 2.25], [1.2, 2.62], [1.26, 2.95]], stem: 1.92, foot: 0.78, base: 1.98, brim: 2.8 },
  martini: { inside: [[0, 1.72], [0.05, 1.74], [1.3, 3.05]], stem: 1.68, foot: 0.8, base: 1.72, brim: 2.86 },
  margarita: { inside: [[0, 1.18], [0.32, 1.21], [0.55, 1.42], [0.6, 1.75], [0.72, 1.95], [1.16, 2.18], [1.32, 2.72]], stem: 1.12, foot: 0.78, base: 1.18, brim: 2.55 },
  hurricane: { inside: [[0, 0.62], [0.32, 0.65], [0.62, 0.92], [0.67, 1.3], [0.53, 1.8], [0.55, 2.15], [0.74, 2.75], [0.76, 3.2], [0.7, 3.7]], stem: 0.56, foot: 0.66, base: 0.62, brim: 3.5 },
  snifter: { inside: [[0, 0.92], [0.52, 0.97], [0.98, 1.3], [1.08, 1.75], [0.93, 2.3], [0.66, 2.9]], stem: 0.86, foot: 0.74, base: 0.92, brim: 1.6 },
};

const ends = (points, i) => points[Math.min(points.length - 1, Math.max(0, i))];

/** A profile with its corners rounded into curves, from its `from`th point on. */
export function rounded(profile, from = 0, steps = 9) {
  const out = profile.slice(0, from);
  for (let i = from; i < profile.length - 1; i += 1) {
    const [a, b, c, d] = [ends(profile, Math.max(from, i - 1)), profile[i], profile[i + 1], ends(profile, i + 2)];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      out.push([0, 1].map((k) => Math.max(0, 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))));
    }
  }
  return [...out, profile.at(-1)];
}

/** The inside of a glass, curved where the glass is. Straight-sided glasses keep their edges. */
export const smoothProfile = (kind) => (GLASSES[kind].stem && kind !== "martini" ? rounded(GLASSES[kind].inside) : GLASSES[kind].inside);

/** The inside radius at a height. */
export function radiusAt(profile, y) {
  for (let i = 1; i < profile.length; i += 1) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (y <= y1) return y1 === y0 ? r1 : r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0);
  }
  return profile.at(-1)[0];
}

/** The part of the profile a drink fills up to `top`. */
export const filledProfile = (profile, top) => [...profile.filter(([, y]) => y < top - 1e-4), [radiusAt(profile, top), top]];
