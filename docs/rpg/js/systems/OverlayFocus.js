/** The overlays that take over the screen while they are open. */
const MODAL_IDS = [
  "menu-overlay", "terminal-overlay", "rhythm-overlay", "vegas-strip-drive-overlay",
  "dining-overlay", "bar-overlay", "pool-overlay", "balcony-smoke-overlay",
];
const BEHIND_IDS = ["hud", "phaser-root", "touch-pad"];

const isOpen = (node) => !node.hidden && node.getAttribute("aria-hidden") !== "true" && node.childElementCount > 0;

/**
 * Keep keyboard and screen-reader focus inside the open overlay, and make the
 * room behind it inert. Focus goes to the panel, not to a button, so the
 * overlays' own Enter and number keys never fire twice.
 * @returns {() => void} stop watching
 */
export function watchOverlayFocus(doc = document) {
  const overlays = MODAL_IDS.map((id) => doc.getElementById(id)).filter(Boolean);
  const behind = BEHIND_IDS.map((id) => doc.getElementById(id)).filter(Boolean);
  const sync = () => {
    const open = overlays.findLast(isOpen);
    for (const node of behind) node.inert = Boolean(open);
    if (!open) {
      if (doc.activeElement === doc.body) doc.querySelector("#phaser-root canvas")?.focus({ preventScroll: true });
      return;
    }
    if (open.contains(doc.activeElement)) return;
    // The phone and any browser dialog float above an overlay and keep focus.
    if (doc.activeElement?.closest("#rewards-phone, dialog")) return;
    const panel = open.querySelector('[role="dialog"]') ?? open.firstElementChild;
    if (!panel.hasAttribute("tabindex")) panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  };
  const observer = new MutationObserver(sync);
  for (const node of overlays) {
    observer.observe(node, { attributes: true, attributeFilter: ["hidden", "aria-hidden"], childList: true, subtree: true });
  }
  sync();
  return () => observer.disconnect();
}
