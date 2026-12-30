/**
 * One tap acts once.
 *
 * A tap reaches the page twice: `pointerdown` as the finger lands and `click` as
 * it lifts. The walk answers the first, so a room feels immediate, but whatever
 * that opens is then under the finger when the click arrives, and the browser
 * hands it the click. So a tap belongs to the control the finger landed on, as a
 * mouse click does already, and a click that comes out anywhere else is dropped.
 */

const CONTROL = "button, a[href], input, select, textarea, label, summary, [role='button'], [role='tab'], [role='switch'], [role='option']";

const controlAt = (node) => node?.closest?.(CONTROL) ?? null;
const words = (node) => node.getAttribute("aria-label") ?? node.textContent;

/** @param {Element | null} landed @param {Element | null} lifted */
function samePlace(landed, lifted) {
  const from = controlAt(landed);
  const to = controlAt(lifted);
  if (!to) return landed === lifted || Boolean(landed?.contains?.(lifted) || lifted?.contains?.(landed));
  if (from === to) return true;
  // A panel may redraw itself under the finger: the same button, made again.
  return Boolean(from && !from.isConnected && from.tagName === to.tagName && words(from) === words(to));
}

/**
 * Install the rule for the whole page. Keys, mice, and clicks made by code are not touched.
 * @returns {() => void} take it away again
 */
export function oneTapOnce(win = window) {
  /** Where the last finger landed, until its click has been judged. */
  let landed = null;
  const down = (e) => { landed = e.pointerType === "mouse" ? null : e.target; };
  const cancel = () => { landed = null; };
  const click = (e) => {
    if (!landed || !e.isTrusted || e.detail === 0) return;
    const from = landed;
    // One click to a tap: a label's click goes on to its box with nothing left to check.
    landed = null;
    if (samePlace(from, e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  win.addEventListener("pointerdown", down, true);
  win.addEventListener("pointercancel", cancel, true);
  win.addEventListener("click", click, true);
  return () => {
    win.removeEventListener("pointerdown", down, true);
    win.removeEventListener("pointercancel", cancel, true);
    win.removeEventListener("click", click, true);
  };
}
