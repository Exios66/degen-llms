/**
 * The arcade's own instrument: cabinet effects and the voices that play the
 * stage songs. It keeps a separate audio context because a rhythm game is timed
 * against that context's clock, and pausing the song pauses the clock.
 */
import { seeded } from "../../gfx/hash.js";
import { getSetting, onSettingChange } from "../../settings.js";
import { sfx } from "../../sound.js";

let kit = null;
const rng = seeded(20120);

/** Open the context (needs a tap or key first). Null where Web Audio is missing. */
export function instrument() {
  if (kit) return kit;
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context) return null;
  let ctx;
  try { ctx = new Context({ latencyHint: "interactive" }); } catch { return null; }
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.ratio.value = 8;
  master.connect(limiter).connect(ctx.destination);
  const bus = (level = 1) => { const node = ctx.createGain(); node.gain.value = level; node.connect(master); return node; };
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rng() * 2 - 1;
  kit = { ctx, master, music: bus(), sfx: bus(), noise };
  const level = () => {
    master.gain.value = getSetting("muted") ? 0 : getSetting("master");
    kit.music.gain.value = 0.3 + getSetting("music") * 0.9;
    if (getSetting("music") === 0) kit.music.gain.value = 0;
    kit.sfx.gain.value = getSetting("sfx");
  };
  level();
  onSettingChange(level);
  return kit;
}

export const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

function envelope(ctx, out, at, dur, gain, attack) {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, attack + 0.01));
  amp.connect(out);
  return amp;
}

/** One pitched note at an absolute context time. */
export function tone(k, out, freq, at, dur, gain, { type = "sine", to = null, attack = 0.004, cutoff = null, detune = 0, q = 1 } = {}) {
  const osc = k.ctx.createOscillator();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  const amp = envelope(k.ctx, out, at, dur, gain, attack);
  if (cutoff) {
    const low = k.ctx.createBiquadFilter();
    low.type = "lowpass";
    low.Q.value = q;
    low.frequency.setValueAtTime(cutoff, at);
    low.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.35), at + dur);
    osc.connect(low).connect(amp);
  } else osc.connect(amp);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

export function hiss(k, out, at, dur, gain, { freq = 3000, to = null, q = 0.8, type = "bandpass", attack = 0.002 } = {}) {
  const src = k.ctx.createBufferSource();
  src.buffer = k.noise;
  src.loop = true;
  const band = k.ctx.createBiquadFilter();
  band.type = type;
  band.Q.value = q;
  band.frequency.setValueAtTime(freq, at);
  if (to) band.frequency.exponentialRampToValueAtTime(to, at + dur);
  src.connect(band).connect(envelope(k.ctx, out, at, dur, gain, attack));
  src.start(at, rng() * 0.8);
  src.stop(at + dur + 0.03);
}

export const DRUMS = {
  kick: (k, out, at, v = 1) => { tone(k, out, 150, at, 0.24, 0.85 * v, { to: 44 }); hiss(k, out, at, 0.012, 0.25 * v, { freq: 3200 }); },
  snare: (k, out, at, v = 1) => { hiss(k, out, at, 0.17, 0.42 * v, { freq: 2400, q: 0.5 }); tone(k, out, 205, at, 0.1, 0.3 * v, { type: "triangle", to: 150 }); },
  hat: (k, out, at, v = 1) => hiss(k, out, at, 0.055, 0.2 * v, { freq: 8200, type: "highpass" }),
  open: (k, out, at, v = 1) => hiss(k, out, at, 0.26, 0.17 * v, { freq: 7600, type: "highpass" }),
  clap: (k, out, at, v = 1) => { for (const d of [0, 0.012, 0.025]) hiss(k, out, at + d, 0.09, 0.26 * v, { freq: 1500, q: 1.1 }); },
  crash: (k, out, at, v = 1) => hiss(k, out, at, 1.3, 0.24 * v, { freq: 5200, type: "highpass" }),
};

const blip = (freq, dur, gain, options) => (k, t) => tone(k, k.sfx, freq, t, dur, gain, options);

const EFFECTS = {
  count: blip(523, 0.12, 0.14, { type: "triangle" }),
  go: blip(1047, 0.35, 0.16, { type: "triangle" }),
  hop: blip(420, 0.09, 0.13, { type: "triangle", to: 720 }),
  bump: blip(150, 0.08, 0.14, { type: "triangle", to: 110 }),
  shoot: (k, t) => { tone(k, k.sfx, 1300, t, 0.12, 0.09, { type: "sawtooth", to: 320, cutoff: 3200 }); },
  march: blip(82, 0.09, 0.26, { type: "triangle", to: 62 }),
  pop: (k, t) => { tone(k, k.sfx, 880, t, 0.12, 0.11, { type: "triangle", to: 240 }); hiss(k, k.sfx, t, 0.16, 0.16, { freq: 3800, to: 900 }); },
  crash: (k, t) => { hiss(k, k.sfx, t, 0.5, 0.4, { freq: 1600, to: 220, q: 0.5 }); tone(k, k.sfx, 130, t, 0.4, 0.35, { to: 38 }); },
  splash: (k, t) => { hiss(k, k.sfx, t, 0.45, 0.3, { freq: 900, to: 2600, q: 0.6, attack: 0.03 }); tone(k, k.sfx, 420, t, 0.25, 0.1, { to: 120 }); },
  brick: (k, t) => { tone(k, k.sfx, 980 + rng() * 240, t, 0.09, 0.12, { type: "triangle" }); hiss(k, k.sfx, t, 0.03, 0.16, { freq: 3400 }); },
  clink: (k, t) => { tone(k, k.sfx, 2300, t, 0.16, 0.08); tone(k, k.sfx, 3450, t, 0.1, 0.05); },
  paddle: (k, t) => { tone(k, k.sfx, 330, t, 0.1, 0.18, { type: "triangle", to: 250 }); hiss(k, k.sfx, t, 0.02, 0.12, { freq: 2200 }); },
  gift: (k, t) => [659, 880, 1175].forEach((f, i) => tone(k, k.sfx, f, t + i * 0.06, 0.18, 0.12, { type: "triangle" })),
  level: (k, t) => [523, 659, 784, 1047].forEach((f, i) => tone(k, k.sfx, f, t + i * 0.09, 0.3, 0.14, { type: "triangle" })),
  over: (k, t) => [392, 349, 311, 262].forEach((f, i) => tone(k, k.sfx, f, t + i * 0.14, 0.32, 0.12, { type: "triangle" })),
  siren: (k, t) => tone(k, k.sfx, 640, t, 0.26, 0.05, { type: "sine", to: 880 }),
  miss: blip(120, 0.12, 0.18, { type: "sawtooth", to: 80, cutoff: 700 }),
  ticket: (k, t) => { hiss(k, k.sfx, t, 0.03, 0.16, { freq: 2600, q: 2 }); tone(k, k.sfx, 1250, t, 0.03, 0.05, { type: "square" }); },
  horn: (k, t) => { tone(k, k.sfx, 392, t, 0.3, 0.1, { type: "sawtooth", cutoff: 1500 }); tone(k, k.sfx, 494, t, 0.3, 0.08, { type: "sawtooth", cutoff: 1500 }); },
  whoosh: (k, t) => hiss(k, k.sfx, t, 0.35, 0.22, { freq: 500, to: 2400, q: 0.9, attack: 0.1 }),
  skid: (k, t) => hiss(k, k.sfx, t, 0.4, 0.2, { freq: 1700, to: 1100, q: 5, attack: 0.02 }),
};

/** Play a cabinet effect, or one of the resort's own by name. */
export function play(name) {
  if (!EFFECTS[name]) { sfx(name); return; }
  if (getSetting("muted")) return;
  const k = instrument();
  if (k?.ctx.state === "running") EFFECTS[name](k, k.ctx.currentTime);
}

/** A steady engine note; call the returned `set(0..1)` as the revs change and `stop()` when done. */
export function engineHum() {
  const k = instrument();
  if (!k) return { set() {}, stop() {} };
  const a = k.ctx.createOscillator();
  const b = k.ctx.createOscillator();
  const low = k.ctx.createBiquadFilter();
  const amp = k.ctx.createGain();
  a.type = "sawtooth";
  b.type = "triangle";
  low.type = "lowpass";
  low.frequency.value = 260;
  amp.gain.value = 0.0001;
  a.connect(low);
  b.connect(low);
  low.connect(amp).connect(k.sfx);
  a.start();
  b.start();
  return {
    set(revs) {
      const t = k.ctx.currentTime;
      a.frequency.setTargetAtTime(46 + revs * 74, t, 0.08);
      b.frequency.setTargetAtTime(23.5 + revs * 37, t, 0.08);
      low.frequency.setTargetAtTime(180 + revs * 520, t, 0.1);
      amp.gain.setTargetAtTime(0.035 + revs * 0.05, t, 0.1);
    },
    stop() {
      amp.gain.setTargetAtTime(0.0001, k.ctx.currentTime, 0.05);
      a.stop(k.ctx.currentTime + 0.4);
      b.stop(k.ctx.currentTime + 0.4);
    },
  };
}
