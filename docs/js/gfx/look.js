/** How the 3D views should look: the walk's picture style and the graphics quality. Kept apart from three.js so a menu can change them without loading the 3D engine. */
const LOOK_KEY = "mandalay-look";
const QUALITY_KEY = "mandalay-graphics";
export const LOOKS = [["modern", "Modern 3D"], ["pixel", "Pixel art"]];
export const QUALITY_TIERS = ["low", "medium", "high", "ultra"];

/** Choices the browser would not store. They hold until the page closes. */
const unsaved = new Map();

/** The address bar wins, for tests and captures; then what was chosen, if it is one of `known`. */
function read(key, param, known) {
  const fromUrl = new URLSearchParams(window.location.search).get(param);
  if (known.includes(fromUrl)) return fromUrl;
  let saved = unsaved.get(key);
  try { saved ??= localStorage.getItem(key); } catch { /* storage blocked */ }
  return known.includes(saved) ? saved : known[0];
}

function write(key, event, value, standard) {
  unsaved.delete(key);
  try {
    if (value === standard) localStorage.removeItem(key); else localStorage.setItem(key, value);
  } catch { unsaved.set(key, value); }
  window.dispatchEvent(new CustomEvent(event, { detail: value }));
}

/** "modern" or "pixel": big square pixels, a short palette and dark outlines. */
export const lookSetting = () => read(LOOK_KEY, "look", ["modern", "pixel"]);
/** Remember a style and redraw any open 3D view in it. */
export const setLook = (look) => write(LOOK_KEY, "mandalay:look", look, "modern");

/** "auto" or a tier name. */
export const graphicsSetting = () => read(QUALITY_KEY, "quality", ["auto", ...QUALITY_TIERS]);
/** Remember a quality and redraw every open 3D view at it. */
export const setGraphics = (quality) => write(QUALITY_KEY, "mandalay:graphics", quality, "auto");
