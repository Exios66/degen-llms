/** Letter shortcuts for a game screen. They stand down for dialogs, the phone and text fields. */
import { modalOpen } from "./dialogs.js";

/**
 * @param {object} ctx host context
 * @param {HTMLElement} root the screen, which must be on the page for keys to count
 * @param {Record<string, HTMLButtonElement | (() => HTMLButtonElement | null)>} keys key to the button it presses
 * @returns {() => void} stop listening
 */
export function screenKeys(ctx, root, keys) {
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || !root.isConnected || modalOpen() || ctx.rewardsPhone?.isOpen?.()) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    const entry = keys[e.key.toLowerCase()];
    const button = typeof entry === "function" ? entry() : entry;
    if (!button || button.disabled || button.offsetParent === null) return;
    e.preventDefault();
    button.click();
  };
  document.addEventListener("keydown", onKey);
  return () => document.removeEventListener("keydown", onKey);
}
