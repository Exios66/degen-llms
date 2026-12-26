let available = null;

/** Whether this browser can draw the 3D resort. Asked once: every probe costs a context, and browsers keep only a few. */
export function webglAvailable() {
  if (available === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      available = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { available = false; }
  }
  return available;
}
