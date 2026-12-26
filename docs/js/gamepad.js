/**
 * Gamepad support for the casino and the resort walk. The left stick walks when
 * someone is walking; everywhere else it moves focus between controls, A
 * presses, B goes back and Start opens the menu.
 */
const NAMES = { 0: "a", 1: "b", 2: "x", 3: "y", 5: "run", 7: "run", 9: "start", 12: "up", 13: "down", 14: "left", 15: "right" };
const KEYS = { a: "Enter", b: "Escape", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DEADZONE = 0.28;
const REPEAT_MS = 190;

const FOCUSABLE = "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

function topLayer() {
  return document.querySelector("dialog[open]")
    ?? document.querySelector(".encounter-overlay--active")
    ?? document.body;
}

/** Move focus to the nearest control in a direction. */
export function moveFocus(dir) {
  const [dx, dy] = STEP[dir];
  const items = [...topLayer().querySelectorAll(FOCUSABLE)].filter((n) => !n.disabled && n.getClientRects().length);
  const from = items.includes(document.activeElement) ? document.activeElement.getBoundingClientRect() : null;
  if (!from) { items[0]?.focus(); return; }
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const item of items) {
    if (item === document.activeElement) continue;
    const box = item.getBoundingClientRect();
    const x = box.left + box.width / 2 - cx;
    const y = box.top + box.height / 2 - cy;
    const along = x * dx + y * dy;
    if (along < 4) continue;
    const score = along + 2.4 * Math.abs(x * dy + y * dx);
    if (score < bestScore) { bestScore = score; best = item; }
  }
  best?.focus();
  best?.scrollIntoView({ block: "nearest" });
}

/** Offer a press to the page as a key first, so screens with their own keys keep them. */
function sendKey(name) {
  const target = document.activeElement ?? document.body;
  return !target.dispatchEvent(new KeyboardEvent("keydown", { key: KEYS[name], code: KEYS[name], bubbles: true, cancelable: true }));
}

function press(name) {
  const active = document.activeElement;
  const dialog = document.querySelector("dialog[open]");
  if (name === "b" && dialog) { dialog.close(); return; }
  if (active?.type === "range" && (name === "left" || name === "right")) {
    if (name === "left") active.stepDown(5); else active.stepUp(5);
    active.dispatchEvent(new Event("input", { bubbles: true }));
    active.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (active?.tagName === "SELECT" && (name === "left" || name === "right")) {
    const to = active.selectedIndex + STEP[name][0];
    if (to < 0 || to >= active.length) return;
    active.selectedIndex = to;
    active.dispatchEvent(new Event("input", { bubbles: true }));
    active.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (sendKey(name)) return;
  if (STEP[name]) moveFocus(name);
  else if (name === "a" && active?.matches?.(FOCUSABLE)) active.click();
}

/**
 * @param {{ isWalking?: () => boolean, onWalk?: (v: { x: number, y: number, run: boolean }) => void, onButton?: (name: string) => boolean }} hooks
 *   onButton returns true when the host used the button itself.
 */
export function startGamepad({ isWalking = () => false, onWalk = () => {}, onButton = () => false } = {}) {
  let running = false;
  let held = new Set();
  let nextRepeat = 0;
  const loop = (now) => {
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (!pad) { running = false; onWalk({ x: 0, y: 0, run: false }); return; }
    requestAnimationFrame(loop);
    const down = new Set();
    pad.buttons.forEach((b, i) => { if (b.pressed && NAMES[i]) down.add(NAMES[i]); });
    let [x = 0, y = 0] = pad.axes;
    if (Math.hypot(x, y) < DEADZONE) { x = 0; y = 0; }
    if (down.size || x || y) document.documentElement.dataset.input = "gamepad";
    const walking = isWalking();
    if (walking) {
      for (const dir of Object.keys(STEP)) if (down.has(dir)) { x = STEP[dir][0] || x; y = STEP[dir][1] || y; }
      onWalk({ x, y, run: down.has("run") });
    } else {
      onWalk({ x: 0, y: 0, run: false });
      if (Math.abs(x) > 0.55) down.add(x < 0 ? "left" : "right");
      else if (Math.abs(y) > 0.55) down.add(y < 0 ? "up" : "down");
    }
    for (const name of down) {
      const fresh = !held.has(name);
      if (!fresh && !(STEP[name] && now > nextRepeat)) continue;
      if (walking && STEP[name]) continue;
      nextRepeat = now + (fresh ? REPEAT_MS * 2 : REPEAT_MS);
      if (fresh && onButton(name)) continue;
      if (!walking && name !== "run") press(name);
    }
    held = down;
  };
  const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  window.addEventListener("gamepadconnected", start);
  const leave = () => { delete document.documentElement.dataset.input; };
  window.addEventListener("pointermove", leave, { passive: true });
  window.addEventListener("keydown", (e) => { if (e.isTrusted) leave(); });
  if ([...(navigator.getGamepads?.() ?? [])].some(Boolean)) start();
}
