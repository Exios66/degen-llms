/**
 * The rhythm engine behind Showgirl Beat and the House of Blues stage: notes
 * run down a lit highway to a strike line and are judged against the song's own
 * clock. With no sound available the simulation clock keeps time instead.
 */
import { instrument, DRUMS } from "../engine/audio.js";
import { HEIGHT, WIDTH } from "../engine/runner.js";
import { INK, TAU, box, clamp, disc, lerp, mix, pool, rgba, vertical, write } from "../engine/paint.js";
import { Band } from "./band.js";
import { LEVELS, chartFor, songLength } from "./songs.js";

/** Seconds either side of a note, best first. Points are a share of a perfect hit. */
export const WINDOWS = [
  { id: "perfect", word: "Perfect", within: 0.048, share: 1, crowd: 0.022, color: INK.gold },
  { id: "great", word: "Great", within: 0.092, share: 0.7, crowd: 0.012, color: INK.aqua },
  { id: "good", word: "Good", within: 0.14, share: 0.4, crowd: 0.004, color: INK.cream },
];
export const REACH = WINDOWS.at(-1).within;
export const comboMultiplier = (combo) => (combo >= 50 ? 4 : combo >= 25 ? 3 : combo >= 10 ? 2 : 1);

const GRADES = [[0.95, "S"], [0.87, "A"], [0.75, "B"], [0.6, "C"], [0, "D"]];
export const gradeFor = (accuracy) => GRADES.find(([floor]) => accuracy >= floor)[1];

/** Judges a chart. Knows nothing about sound or drawing. */
export class Judge {
  constructor(chart, points = 10_000) {
    this.notes = chart.map((n) => ({ ...n, done: null }));
    let ceiling = 0;
    chart.forEach((_, i) => { ceiling += comboMultiplier(i + 1); });
    this.unit = ceiling ? points / ceiling : 0;
    this.raw = 0;
    this.combo = 0;
    this.best = 0;
    this.crowd = 0.6;
    this.strays = 0;
    this.counts = { perfect: 0, great: 0, good: 0, missed: 0 };
    this.first = 0;
  }

  get score() { return Math.round(this.raw); }

  get judged() { return this.counts.perfect + this.counts.great + this.counts.good + this.counts.missed; }

  get accuracy() {
    const { perfect, great, good } = this.counts;
    return this.judged ? clamp((perfect + great * 0.7 + good * 0.4 - this.strays * 0.25) / this.judged, 0, 1) : 0;
  }

  /** @returns {{ window: object, note: object } | null} null for a stray press */
  press(lane, time) {
    let note = null;
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t > time + REACH) break;
      if (n.done || n.lane !== lane || Math.abs(n.t - time) > REACH) continue;
      if (!note || Math.abs(n.t - time) < Math.abs(note.t - time)) note = n;
    }
    if (!note) {
      this.strays += 1;
      this.combo = 0;
      this.crowd = Math.max(0, this.crowd - 0.03);
      return null;
    }
    const off = Math.abs(note.t - time);
    const window = WINDOWS.find((w) => off <= w.within);
    note.done = window.id;
    this.counts[window.id] += 1;
    this.combo += 1;
    this.best = Math.max(this.best, this.combo);
    this.raw += this.unit * window.share * comboMultiplier(this.combo);
    this.crowd = Math.min(1, this.crowd + window.crowd);
    return { window, note };
  }

  /** Count notes that have gone by unplayed. */
  sweep(time) {
    const gone = [];
    while (this.first < this.notes.length && this.notes[this.first].t < time - REACH) {
      const n = this.notes[this.first++];
      if (n.done) continue;
      n.done = "missed";
      this.counts.missed += 1;
      this.combo = 0;
      this.crowd = Math.max(0, this.crowd - 0.055);
      gone.push(n);
    }
    return gone;
  }
}

const STRIKE = 536;
const HORIZON = 214;
const DEPTH = 4.2;
const FAR = 1 / (1 + DEPTH);

/** Scale and height of a point `z` of the way up the highway: 0 at the strike line, 1 at the horizon. */
export function project(z) {
  const s = 1 / (1 + DEPTH * z);
  return { s, y: HORIZON + (STRIKE - HORIZON) * ((s - FAR) / (1 - FAR)) };
}

export class BeatGame {
  /**
   * @param {{ fx: object, sound: Function }} kit
   * @param {{ song: object, level: number, scenery: object, lanes: { color: string, label: string }[], silent?: boolean, rate?: number }} spec
   *        rate speeds the simulation clock up for tests; it needs `silent`.
   */
  constructor({ fx, sound }, { song, level = 1, scenery, lanes, silent = false, rate = 1, keys, pads }) {
    this.fx = fx;
    this.sound = sound;
    this.song = song;
    this.levelIndex = level;
    this.plan = LEVELS[level];
    this.lanes = lanes;
    this.scenery = scenery;
    this.silent = silent;
    this.rate = rate;
    this.keys = keys;
    this.pads = pads;
    this.touch = "lanes";
    this.judge = new Judge(chartFor(song, level), this.plan.points);
    this.length = songLength(song);
    this.clock = -1.2;
    this.glow = lanes.map(() => 0);
    this.lit = lanes.map(() => null);
    this.said = { word: "", color: INK.cream, age: 9 };
    this.failed = false;
    this.over = false;
    this.pilotNext = 0;
    this.width = lanes.length === 4 ? 372 : 336;
  }

  get beat() { return (this.clock * this.song.bpm) / 60; }

  status() {
    const { score, combo, crowd } = this.judge;
    return { score, level: this.levelIndex + 1, lives: null, note: combo >= 10 ? `${combo} in a row, x${comboMultiplier(combo)}` : this.song.title, gauge: crowd };
  }

  result() {
    const { score, counts, best, accuracy, strays } = this.judge;
    return { score, level: this.levelIndex + 1, cleared: !this.failed && this.over, detail: { ...counts, strays, best, accuracy, grade: this.failed ? "D" : gradeFor(accuracy), song: this.song.title, plan: this.plan.name } };
  }

  begin() {
    if (this.silent) return;
    const k = instrument();
    if (!k) return;
    k.ctx.resume?.();
    this.kit = k;
    this.band = new Band(k, this.song);
    this.band.start(0.6);
    this.stalled = 0;
  }

  frame() { this.band?.pump(); }

  suspend(paused) {
    if (!this.kit) return;
    if (paused) this.kit.ctx.suspend(); else this.kit.ctx.resume();
  }

  dispose() {
    this.band?.stop();
    this.band = null;
    if (this.kit?.ctx.state === "suspended") this.kit.ctx.resume();
  }

  /** Song time this instant. */
  readClock() { return this.band ? this.band.time : this.clock; }

  step(dt) {
    if (this.band) {
      const heard = this.band.time;
      this.stalled = heard > this.clock ? 0 : this.stalled + dt;
      this.clock = Math.max(this.clock, heard);
      if (this.stalled > 1.2) { this.band.stop(); this.band = null; }
    } else this.clock += dt * this.rate;

    this.said.age += dt;
    this.glow = this.glow.map((v) => Math.max(0, v - dt * 5));
    for (const note of this.judge.sweep(this.clock)) {
      this.say("Missed", INK.loss);
      this.fx.burst(this.laneX(note.lane, 1), STRIKE, INK.mauve, { count: 5, speed: 70 });
      this.band?.hear(false);
    }
    if (this.judge.crowd <= 0) {
      this.failed = true;
      this.over = true;
      this.sound("over");
      this.band?.stop();
      this.band = null;
    } else if (this.clock > this.length + 0.5) this.over = true;
  }

  /** Dancers and lights keep moving under the results. */
  idle(dt) { this.clock += dt; }

  say(word, color) { this.said = { word, color, age: 0 }; }

  press(name) {
    const lane = Number(String(name).replace("lane", ""));
    if (this.over || !(lane >= 0 && lane < this.lanes.length)) return;
    this.glow[lane] = 1;
    if (this.song.drummer && this.kit) DRUMS[["kick", "snare", "hat"][lane]](this.kit, this.kit.sfx, this.kit.ctx.currentTime, 0.8);
    const hit = this.judge.press(lane, this.readClock());
    const x = this.laneX(lane, 1);
    if (!hit) {
      this.say("Stray", INK.loss);
      if (!this.song.drummer) this.sound("miss");
      this.fx.shake(3);
      return;
    }
    const { window } = hit;
    this.lit[lane] = { at: this.clock, color: window.color };
    this.band?.hear(true);
    this.say(window.word, window.color);
    this.fx.burst(x, STRIKE, [this.lanes[lane].color, window.color], { count: window.id === "perfect" ? 18 : 9, speed: 210, life: 0.45, angle: -Math.PI / 2, spread: 2.2, size: 2.6, gravity: 420 });
    this.fx.ring(x, STRIKE, window.color, { size: window.id === "perfect" ? 54 : 38, life: 0.3 });
    if ([25, 50, 100, 200].includes(this.judge.combo)) {
      this.fx.word(`${this.judge.combo} in a row`, WIDTH / 2, 330, { size: 28, color: INK.cream });
      this.fx.shake(4);
    }
  }

  /** Attract mode: play what is written, a touch human. */
  pilot() {
    const { notes } = this.judge;
    while (this.pilotNext < notes.length && notes[this.pilotNext].t <= this.clock + 0.012 * ((this.pilotNext % 5) - 2)) {
      this.press(`lane${notes[this.pilotNext].lane}`);
      this.pilotNext += 1;
    }
  }

  lanesAt(x) {
    const n = this.lanes.length;
    return `lane${clamp(Math.floor(((x - (WIDTH - this.width) / 2) / this.width) * n), 0, n - 1)}`;
  }

  laneX(lane, s) {
    return WIDTH / 2 + ((lane + 0.5) / this.lanes.length - 0.5) * this.width * s;
  }

  draw(g, sprites, now) {
    const pulse = this.clock > 0 ? (1 - (this.beat % 1)) ** 2 : 0;
    this.scenery.draw(g, sprites, { beat: Math.max(0, this.beat), pulse: this.fx.calm ? 0.3 : pulse, crowd: this.judge.crowd, now });
    this.drawHighway(g, pulse);
    for (let i = this.judge.notes.length - 1; i >= this.judge.first; i--) {
      const n = this.judge.notes[i];
      const z = (n.t - this.clock) / this.plan.lead;
      if (z < 1.02 && z > -0.14 && (!n.done || n.done === "missed")) this.drawNote(g, sprites, n, z);
    }
    this.drawPads(g, sprites);
    this.drawWords(g);
  }

  drawHighway(g, pulse) {
    const n = this.lanes.length;
    const far = project(1);
    const near = project(-0.17);
    const edge = (side, p) => WIDTH / 2 + side * (this.width / 2 + 6) * p.s;
    g.beginPath();
    g.moveTo(edge(-1, far), far.y);
    g.lineTo(edge(1, far), far.y);
    g.lineTo(edge(1, near), near.y);
    g.lineTo(edge(-1, near), near.y);
    g.closePath();
    g.fillStyle = vertical(g, far.y, near.y, "rgba(30, 14, 42, 0.5)", "rgba(24, 11, 34, 0.93)", "rgba(16, 7, 24, 0.97)");
    g.fill();
    for (let lane = 0; lane < n; lane++) {
      const x0 = (p) => WIDTH / 2 + (lane / n - 0.5) * this.width * p.s;
      const x1 = (p) => WIDTH / 2 + ((lane + 1) / n - 0.5) * this.width * p.s;
      const strike = project(0);
      if (this.glow[lane] > 0) {
        const mid = project(0.55);
        g.beginPath();
        g.moveTo(x0(mid), mid.y); g.lineTo(x1(mid), mid.y); g.lineTo(x1(strike), strike.y); g.lineTo(x0(strike), strike.y);
        g.closePath();
        g.fillStyle = vertical(g, mid.y, strike.y, rgba(this.lanes[lane].color, 0), rgba(this.lanes[lane].color, 0.42 * this.glow[lane]));
        g.fill();
      }
      if (lane) {
        g.strokeStyle = "rgba(255, 233, 196, 0.14)";
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(x0(far), far.y); g.lineTo(x0(near), near.y); g.stroke();
      }
    }
    const beats = this.plan.lead * (this.song.bpm / 60);
    for (let b = Math.ceil(this.beat); b < this.beat + beats; b++) {
      const p = project((b - this.beat) / beats);
      const strong = b % 4 === 0;
      g.strokeStyle = `rgba(255, 217, 138, ${(strong ? 0.4 : 0.13) * p.s + 0.04})`;
      g.lineWidth = (strong ? 2.6 : 1.2) * p.s + 0.3;
      g.beginPath(); g.moveTo(edge(-1, p), p.y); g.lineTo(edge(1, p), p.y); g.stroke();
    }
    for (const side of [-1, 1]) {
      g.strokeStyle = mix(INK.brass, "#fff6e2", pulse * 0.6);
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(edge(side, far), far.y); g.lineTo(edge(side, near), near.y); g.stroke();
    }
  }

  drawNote(g, sprites, n, z) {
    const p = project(z);
    const { color } = this.lanes[n.lane];
    const w = (this.width / this.lanes.length) * 0.84;
    const h = this.song.drummer ? 40 : 30;
    const fade = clamp((1.02 - z) * 7, 0, 1) * (n.done === "missed" ? 0.3 : 1);
    sprites.put(g, `note${n.lane}`, this.laneX(n.lane, p.s), p.y, w + 26, h + 26, (b) => (this.song.drummer ? paintDrumNote(b, w, h, color) : paintJewel(b, w, h, color)), { sx: p.s, sy: p.s, alpha: fade });
  }

  drawPads(g, sprites) {
    const w = this.width / this.lanes.length;
    this.lanes.forEach((lane, i) => {
      const x = this.laneX(i, 1);
      const glow = this.glow[i];
      g.save();
      g.translate(x, STRIKE + glow * 3);
      g.beginPath(); g.ellipse(0, 0, w * 0.45, 17, 0, 0, TAU);
      g.fillStyle = rgba(lane.color, 0.14 + glow * 0.5);
      g.fill();
      g.strokeStyle = mix(lane.color, "#ffffff", glow * 0.7);
      g.lineWidth = 2.6 + glow * 2;
      g.stroke();
      g.restore();
      if (glow > 0) pool(g, x, STRIKE, 60 * glow, lane.color, 0.5 * glow);
      sprites.put(g, `pad${i}`, x, STRIKE + 58 + glow * 3, w - 4, 54, (b) => {
        box(b, -(w - 14) / 2, -20, w - 14, 42, 12, "rgba(4, 2, 8, 0.6)");
        box(b, -(w - 14) / 2, -23, w - 14, 42, 12, vertical(b, -23, 19, mix(lane.color, "#ffffff", 0.28), mix(lane.color, "#1b1026", 0.42)));
        write(b, lane.label, 0, -2, { size: 19 - Math.max(0, lane.label.length - 4), color: "#1b0f22", weight: 800 });
      });
    });
  }

  drawWords(g) {
    const { word, color, age } = this.said;
    if (age < 0.5 && word) {
      g.globalAlpha = clamp(2 - age * 4, 0, 1);
      write(g, word, WIDTH / 2, 456 - age * 22, { size: 27 + (this.fx.calm ? 0 : (0.12 - Math.min(0.12, age)) * 60), color, weight: 800, glow: "rgba(12, 6, 18, 0.9)" });
      g.globalAlpha = 1;
    }
    const { combo, crowd } = this.judge;
    if (combo >= 5) {
      write(g, String(combo), 34, 322, { size: 32, color: INK.cream, weight: 800 });
      write(g, `x${comboMultiplier(combo)}`, 34, 350, { size: 17, color: INK.gold, weight: 700 });
    }
    const h = 180;
    box(g, WIDTH - 26, 240, 10, h, 5, "rgba(8, 4, 13, 0.7)");
    const fill = lerp(6, h, crowd);
    box(g, WIDTH - 26, 240 + h - fill, 10, fill, 5, crowd < 0.25 ? INK.loss : vertical(g, 240, 240 + h, INK.gold, INK.coral));
  }
}

function paintJewel(g, w, h, color) {
  pool(g, 0, 0, w * 0.6, color, 0.42);
  g.beginPath(); g.ellipse(0, 4, w / 2, h / 2, 0, 0, TAU); g.fillStyle = "rgba(0, 0, 0, 0.45)"; g.fill();
  g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); g.fillStyle = vertical(g, -h / 2, h / 2, "#fff0cd", INK.brass, "#8a5a1c"); g.fill();
  g.beginPath(); g.ellipse(0, -1, w / 2 - 5, h / 2 - 4.5, 0, 0, TAU); g.fillStyle = vertical(g, -h / 2, h / 2, mix(color, "#ffffff", 0.55), color, mix(color, "#1b0f22", 0.45)); g.fill();
  g.fillStyle = "rgba(255, 255, 255, 0.75)";
  g.beginPath(); g.ellipse(-w * 0.12, -h * 0.2, w * 0.17, h * 0.09, -0.15, 0, TAU); g.fill();
}

function paintDrumNote(g, w, h, color) {
  pool(g, 0, 0, w * 0.55, color, 0.35);
  g.beginPath(); g.ellipse(0, 6, w / 2, h / 2, 0, 0, TAU); g.fillStyle = mix(color, "#140a1a", 0.55); g.fill();
  g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); g.fillStyle = vertical(g, -h / 2, h / 2, mix(color, "#ffffff", 0.35), mix(color, "#000000", 0.2)); g.fill();
  g.beginPath(); g.ellipse(0, -1, w / 2 - 6, h / 2 - 5, 0, 0, TAU); g.fillStyle = vertical(g, -h / 2, h / 2, "#fffaf0", "#e6d3b4"); g.fill();
  disc(g, 0, -1, 4, rgba(color, 0.7));
}
