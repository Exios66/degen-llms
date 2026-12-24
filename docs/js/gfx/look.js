/** The resort walk's picture style. Kept apart from three.js so a menu can change it without loading the 3D engine. */
const LOOK_KEY = "mandalay-look";
export const LOOKS = [["modern", "Modern 3D"], ["pixel", "Pixel art"]];

/** "modern" or "pixel": big square pixels, a short palette and dark outlines. `?look=` wins, for tests and captures. */
export function lookSetting() {
  const fromUrl = new URLSearchParams(window.location.search).get("look");
  if (fromUrl === "pixel" || fromUrl === "modern") return fromUrl;
  try { return localStorage.getItem(LOOK_KEY) === "pixel" ? "pixel" : "modern"; } catch { return "modern"; }
}

/** Remember a style and redraw any open 3D view in it. */
export function setLook(look) {
  try {
    if (look === "modern") localStorage.removeItem(LOOK_KEY); else localStorage.setItem(LOOK_KEY, look);
  } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent("mandalay:look", { detail: look }));
}
