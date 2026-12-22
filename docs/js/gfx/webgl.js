/** Whether this browser can draw the 3D resort. Kept apart from three.js so the check is cheap. */
export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch { return false; }
}
