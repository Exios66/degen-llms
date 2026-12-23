/**
 * Runs a wheel or dice clip on whichever painter the browser can manage: the
 * flat canvas at once, the 3D scene as soon as it has loaded.
 *
 * A painter is { draw(state), dispose(), idles? }. A clip is { seconds, at(t),
 * marks?, rollsUntil? }; clips are timed by the clock, so slow frames never
 * delay a result.
 */
import { graphicsQuality } from "./wheel-dice-kit.js";
import { reducedMotion } from "../settings.js";
import { roll, sfx } from "../sound.js";
import { el } from "./shell.js";

/** True when 3D will run on real graphics hardware, or the player insists on it. */
function wantsSolid() {
  const chosen = graphicsQuality();
  if (!chosen && navigator.webdriver) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(chosen) || !/swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch { return false; }
}

/**
 * @param {{ className: string, label: string, flat: (host: HTMLElement) => object,
 *   solid: () => Promise<(host: HTMLElement) => object>, rest: (seconds: number) => object }} spec
 *   `rest(seconds)` is the state to show between clips.
 */
export function createClipView({ className, label, flat, solid, rest }) {
  const node = el("div", { className: `clip-view ${className}`, role: "img", "aria-label": label });
  let painter = flat(node);
  let clip = null;
  let frame = 0;
  let closed = false;
  let seen = true;
  let still = 0;

  const paint = (state) => {
    try { painter.draw(state); } catch (error) {
      console.warn("3D view failed, drawing it flat", error);
      swap(flat);
      painter.draw(state);
    }
  };
  const swap = (make) => {
    painter?.dispose();
    node.replaceChildren();
    painter = make(node);
  };

  const finish = () => {
    if (!clip) return;
    const { resolve, hush, seconds, at } = clip;
    clip = null;
    hush?.();
    still = performance.now();
    paint(at(seconds));
    resolve();
  };

  const tick = (now) => {
    frame = 0;
    if (closed) return;
    if (clip) {
      const t = ((now - clip.start) / clip.ms) * clip.seconds;
      if (clip.hush && t >= (clip.rollsUntil ?? 0)) { clip.hush(); clip.hush = null; }
      while (clip.marks.length && t >= clip.marks[0].t) sfx(clip.marks.shift().sound);
      if (t >= clip.seconds) finish();
      else paint(clip.at(t));
    } else {
      paint(rest((now - still) / 1000));
    }
    wake();
  };
  const wake = () => {
    if (closed || frame || !seen) return;
    if (clip || (painter.idles && !reducedMotion())) frame = requestAnimationFrame(tick);
  };

  const watcher = new ResizeObserver(() => { if (!clip) paint(rest(0)); });
  watcher.observe(node);
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting || Boolean(clip);
    wake();
  });
  sight.observe(node);

  if (wantsSolid()) {
    solid().then((make) => {
      if (closed) return;
      swap(make);
      node.querySelector("canvas")?.addEventListener("webglcontextlost", () => { if (!closed) { swap(flat); paint(rest(0)); wake(); } });
      if (!clip) paint(rest(0));
      wake();
    }).catch((error) => {
      console.warn("3D view unavailable, drawing it flat", error);
      if (!closed && !node.firstElementChild) swap(flat);
      if (!closed && !clip) paint(rest(0));
    });
  }

  return {
    node,
    get playing() { return Boolean(clip); },
    /** Play a clip over `ms`. Resolves when it ends, is skipped, or cannot be shown. */
    play(next, ms) {
      finish();
      if (closed) return Promise.resolve();
      seen = true;
      return new Promise((resolve) => {
        clip = { ...next, marks: [...(next.marks ?? [])], ms: Math.max(1, ms), start: performance.now(), resolve };
        if (reducedMotion() || document.hidden) { finish(); return; }
        if (next.rollsUntil) clip.hush = roll(next.rumble);
        wake();
      });
    },
    /** Jump to the end. The second half of a double click does not count. */
    skip() { if (clip && performance.now() - clip.start > 350) finish(); },
    /** Redraw the resting state after the game changed underneath it. */
    refresh() { still = performance.now(); if (!clip) paint(rest(0)); wake(); },
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sight.disconnect();
      clip?.hush?.();
      clip?.resolve();
      clip = null;
      painter?.dispose();
    },
  };
}
