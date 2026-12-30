/**
 * Runs one cabinet: sizes the canvas to the device's pixels, steps the game at
 * a fixed 120 Hz whatever the monitor does, and turns keys, touch and gamepad
 * into the same named inputs.
 *
 * A game is an object with
 *   step(dt, input)  advance the simulation
 *   press(name)      left | right | up | down | fire | lane0..lane3
 *   draw(g, sprites, now)
 *   status()         { score, level, lives, note }
 *   over             true once the run is finished
 *   result()         { score, level, cleared }
 * and optionally keys (key to name), touch ("drag" | "swipe" | "lanes"),
 * lanesAt(x), pilot(input) for the attract mode, frame(now) called once per
 * drawn frame, begin() when a paid run starts, and suspend(paused).
 */
import { Fx } from "./fx.js";
import { Gamepad } from "./gamepad.js";
import { FONT_NAME, FONT_SIGN, FONT_UI, INK, Sprites, write } from "./paint.js";
import { play } from "./audio.js";

export const WIDTH = 480;
export const HEIGHT = 640;
const STEP = 1 / 120;
const COUNT_BEAT = 0.62;
const OUTRO = 1.9;

const KEYS = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  a: "left", d: "right", w: "up", s: "down", " ": "fire", z: "fire", Enter: "fire",
};
/** The input a key stands for, or null for a held key's repeat, a shortcut or a key nobody uses. */
export function namedKey(e, keys = KEYS) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return null;
  return keys[e.key] ?? keys[e.key?.toLowerCase?.()] ?? null;
}

const PAD = { a: "fire", x: "fire", rt: "fire", left: "left", right: "right", up: "up", down: "down" };

export function createRunner(canvas, api, makeGame, { countdown = 3, auto = false, listen = true, seed = 7, width = WIDTH, height = HEIGHT, slow = 1 } = {}) {
  const g = canvas.getContext("2d");
  /** Touches count anywhere on the stage, so a thumb can steer from below the screen instead of covering it. */
  const surface = canvas.closest?.(".cab__stage") ?? canvas;
  const sprites = new Sprites();
  const fx = new Fx(seed);
  const pad = new Gamepad();
  const input = { left: false, right: false, up: false, down: false, fire: false, axis: 0, pointer: null };
  const sound = auto ? () => {} : play;
  const game = makeGame({ fx, sound, width, height });
  const keys = game.keys ?? KEYS;
  const pads = game.pads ?? PAD;

  let phase = "idle";
  let clock = 0;
  let shown = "";
  let last = null;
  let spare = 0;
  let now = 0;
  let paused = false;
  let raf = 0;
  let swipe = null;
  let watcher = null;
  let frames = 0;
  let ended = false;

  function fit() {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = Math.round((canvas.clientWidth || width) * ratio);
    const h = Math.round((w * height) / width);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    sprites.at(w / width);
  }

  function report(extra = {}) {
    const status = game.status();
    const line = JSON.stringify(status);
    if (line === shown && !extra.force) return;
    shown = line;
    api.onHud?.(status);
  }

  function setPhase(next) {
    phase = next;
    clock = 0;
  }

  function begin() {
    setPhase("play");
    api.onBegin?.();
    if (!auto) game.begin?.();
  }

  function finish() {
    if (phase !== "play") return;
    setPhase("outro");
    const result = game.result();
    if (result.cleared) fx.confetti(width, height);
    report({ force: true });
    api.onOver?.(result);
  }

  function tick(dt) {
    if (phase === "count") {
      const before = Math.floor(clock / COUNT_BEAT);
      clock += dt;
      if (Math.floor(clock / COUNT_BEAT) !== before) sound(clock >= COUNT_BEAT * countdown ? "go" : "count");
      if (clock >= COUNT_BEAT * countdown) begin();
      return;
    }
    if (phase === "outro") {
      clock += dt;
      game.idle?.(dt);
      if (clock >= OUTRO && !ended) { ended = true; api.onEnded?.(game.result()); }
      return;
    }
    if (phase !== "play") return;
    if (auto) game.pilot?.(input);
    game.step(dt, input);
    if (game.over) finish();
  }

  function draw() {
    const scale = canvas.width / width || 1;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.save();
    fx.jolt(g);
    game.draw(g, sprites, now);
    fx.draw(g);
    g.restore();
    fx.veil(g, width, height);
    if (phase === "count") {
      const left = countdown - Math.floor(clock / COUNT_BEAT);
      const t = (clock % COUNT_BEAT) / COUNT_BEAT;
      g.globalAlpha = Math.min(1, 2 - t * 2);
      write(g, String(left), width / 2, height * 0.44, { size: 120 - (fx.calm ? 0 : t * 26), font: FONT_NAME, weight: 400, color: INK.cream, glow: INK.brass });
      g.globalAlpha = 1;
    }
  }

  function frame(at) {
    raf = requestAnimationFrame(frame);
    const dt = last == null ? 0 : Math.min(0.1, Math.max(0, (at - last) / 1000));
    last = at;
    if (!auto) readPad();
    if (!paused) {
      now += dt;
      spare += dt;
      game.frame?.(now);
      while (spare >= STEP) {
        spare -= STEP;
        if (fx.hold > 0) fx.hold -= STEP;
        else tick(STEP);
      }
      fx.update(dt);
    }
    frames += 1;
    if (frames % slow) return;
    draw();
    report();
  }

  function press(name) {
    if (paused || phase !== "play") return;
    if (name in input) input[name] = true;
    game.press?.(name);
  }

  function release(name) {
    if (name in input) input[name] = false;
  }

  function readPad() {
    const { pressed, released } = pad.poll();
    input.axis = pad.axis;
    for (const b of pressed) {
      if (b === "start" || (b === "b" && !pads.b && !paused)) api.onPause?.();
      else if (pads[b]) press(pads[b]);
    }
    for (const b of released) if (pads[b]) release(pads[b]);
  }

  const onKeyDown = (e) => {
    if (paused || (phase !== "play" && phase !== "count")) return;
    if (e.ctrlKey || e.metaKey || e.altKey || !(keys[e.key] ?? keys[e.key?.toLowerCase?.()])) return;
    e.preventDefault();
    const name = namedKey(e, keys);
    if (name) press(name);
  };
  const onKeyUp = (e) => { const name = keys[e.key] ?? keys[e.key?.toLowerCase?.()]; if (name) release(name); };

  const where = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * width, y: ((e.clientY - r.top) / r.height) * height };
  };
  const onPointerDown = (e) => {
    if (paused || phase !== "play") return;
    e.preventDefault();
    surface.setPointerCapture?.(e.pointerId);
    const at = where(e);
    if (game.touch === "lanes") { press(game.lanesAt(at.x)); return; }
    if (game.touch === "swipe") { swipe = at; return; }
    input.pointer = at.x;
    press("fire");
  };
  const onPointerMove = (e) => {
    if (paused || phase !== "play") return;
    const at = where(e);
    if (game.touch === "drag" && (e.buttons || e.pointerType === "mouse")) input.pointer = at.x;
    if (game.touch !== "swipe" || !swipe) return;
    const dx = at.x - swipe.x;
    const dy = at.y - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    swipe = { ...at, moved: true };
  };
  const onPointerUp = () => {
    if (game.touch === "swipe" && swipe && !swipe.moved) press("up");
    swipe = null;
    release("fire");
  };

  function attach() {
    if (!listen) return;
    surface.addEventListener?.("pointerdown", onPointerDown);
    surface.addEventListener?.("pointermove", onPointerMove);
    surface.addEventListener?.("pointerup", onPointerUp);
    surface.addEventListener?.("pointercancel", onPointerUp);
  }

  function detach() {
    surface.removeEventListener?.("pointerdown", onPointerDown);
    surface.removeEventListener?.("pointermove", onPointerMove);
    surface.removeEventListener?.("pointerup", onPointerUp);
    surface.removeEventListener?.("pointercancel", onPointerUp);
  }

  /** Signs are drawn once and kept, so draw them again when their typefaces arrive. */
  function awaitFonts() {
    const fonts = globalThis.document?.fonts;
    if (!fonts?.load) return;
    const wanted = [`400 20px ${FONT_SIGN}`, `400 20px ${FONT_NAME}`, `700 20px ${FONT_UI}`].filter((f) => !fonts.check(f));
    if (wanted.length) Promise.all(wanted.map((f) => fonts.load(f))).then(() => sprites.forget()).catch(() => {});
  }

  return {
    game,
    get phase() { return phase; },
    get paused() { return paused; },
    start() {
      fit();
      awaitFonts();
      if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
        watcher = new ResizeObserver(fit);
        watcher.observe(canvas);
      }
      attach();
      if (countdown > 0) { setPhase("count"); sound("count"); } else begin();
      report({ force: true });
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      watcher?.disconnect();
      detach();
      game.dispose?.();
      phase = "idle";
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      for (const key of ["left", "right", "up", "down", "fire"]) input[key] = false;
      game.suspend?.(value);
    },
    /** End the run now and keep what was earned. */
    finish,
    /** Named input from on-screen buttons; add "-up" when a held one is let go. */
    input(name) { if (name.endsWith("-up")) release(name.slice(0, -3)); else press(name); },
    /** The host passes keys on, so it can keep Esc and Tab for itself. */
    keyDown: onKeyDown,
    keyUp: onKeyUp,
    /** One frame from a few seconds in, for people who asked for less motion. */
    still(seconds = 5) {
      fit();
      phase = "play";
      for (let t = 0; t < seconds && !game.over; t += STEP) { game.pilot?.(input); game.step(STEP, input); now += STEP; }
      fx.clear();
      draw();
      const fonts = globalThis.document?.fonts;
      fonts?.ready.then(() => { sprites.forget(); draw(); });
    },
  };
}
