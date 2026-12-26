/**
 * Says when a screen that fills the page comes up and when the last one has gone,
 * so a host drawing a 3D room behind it can rest. Screens open on top of one
 * another, so they are counted: only the first and the last are announced.
 */
let covers = 0;

/** Say that something the browser's Back should close first has opened over the page: the phone, or a dialog. */
export const stepIn = () => document.dispatchEvent?.(new CustomEvent("step-in"));

/** @param {boolean} covered true when a screen opens, false when it closes */
export function coverPage(covered) {
  const before = covers;
  covers = Math.max(0, covers + (covered ? 1 : -1));
  if (Boolean(before) !== Boolean(covers)) document.dispatchEvent?.(new CustomEvent("page-cover", { detail: covered }));
}
