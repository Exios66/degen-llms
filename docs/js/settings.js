/**
 * Player options for this browser. They belong to the person, not the save slot.
 * Graphics quality lives in gfx/stage.js because the 3D rooms load it alone.
 */
const KEY = "mandalay-settings";

const DEFAULTS = {
  master: 0.8, music: 0.45, sfx: 0.9, ambience: 0.5, muted: false,
  motion: "auto", text: "normal", speed: 1, hints: true, odds: true, felt: "green",
};

const listeners = new Set();
let current = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const known = Object.entries(saved).filter(([key, value]) => typeof value === typeof DEFAULTS[key]);
    return { ...DEFAULTS, ...Object.fromEntries(known) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function getSetting(key) {
  return current[key];
}

export function setSetting(key, value) {
  current = { ...current, [key]: value };
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* storage blocked: applies to this visit */ }
  applySettings();
  for (const listener of listeners) listener(key, value);
}

export function onSettingChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Reflect the options CSS cares about on <html>. */
export function applySettings() {
  if (typeof document === "undefined") return;
  const { dataset } = document.documentElement;
  if (current.motion === "reduced") dataset.motion = "reduced";
  else delete dataset.motion;
  dataset.text = current.text;
  dataset.odds = current.odds ? "on" : "off";
}

export function reducedMotion() {
  return current.motion === "reduced"
    || (typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches));
}

/** A phone or tablet with nothing but fingers: tell the player what to tap, not which key to press. */
export function touchOnly() {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(hover: none) and (pointer: coarse)")?.matches);
}

/** How long a table animation should take, given the game speed and motion options. */
export function pace(ms) {
  return reducedMotion() ? Math.min(ms, 60) : ms / current.speed;
}
