/** Plays a song through Web Audio, a fraction of a second ahead of the listener. */
import { DRUMS, hiss, pitch, tone } from "../engine/audio.js";
import { barsOf, chordNotes, melody, songLength, stepTime } from "./songs.js";

const AHEAD = 0.25;

const LEADS = {
  brass(k, out, f, at, dur, gain) {
    for (const detune of [-7, 7]) tone(k, out, f, at, dur, gain * 0.5, { type: "sawtooth", cutoff: 3400, detune, attack: 0.018 });
    tone(k, out, f / 2, at, dur, gain * 0.35, { type: "square", cutoff: 1200, attack: 0.02 });
  },
  synth(k, out, f, at, dur, gain) {
    for (const detune of [-11, 0, 11]) tone(k, out, f, at, dur + 0.12, gain * 0.36, { type: "sawtooth", cutoff: 4200, detune, attack: 0.012, q: 3 });
  },
  guitar(k, out, f, at, dur, gain) {
    tone(k, out, f * 0.985, at, Math.max(0.3, dur + 0.15), gain * 0.7, { type: "sawtooth", cutoff: 2400, to: f, q: 2.5 });
    tone(k, out, f, at, Math.max(0.2, dur), gain * 0.35, { type: "triangle" });
    hiss(k, out, at, 0.02, gain * 0.3, { freq: 3200 });
  },
  organ(k, out, f, at, dur, gain) {
    [[1, 0.6], [2, 0.32], [3, 0.2], [4, 0.1]].forEach(([n, g]) => tone(k, out, f * n, at, dur + 0.05, gain * g, { attack: 0.01 }));
  },
};

const BASS = {
  octaves: [[0, 0], [2, 12], [4, 0], [6, 12], [8, 0], [10, 12], [12, 0], [14, 12]],
  pulse: [0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, 0]),
  walk: [[0, 0], [4, 4], [8, 7], [12, 9]],
  shuffle: [[0, 0], [2, 0], [4, 7], [6, 7], [8, 9], [10, 9], [12, 7], [14, 7]],
};

/** Every sound in the song as `{ t, play(k, buses, at) }`, in order. */
function arrange(song, { ghostDrums }) {
  const events = [];
  const add = (t, play) => events.push({ t, play });
  barsOf(song).forEach((bar, b) => {
    const { section } = bar;
    const at = (s) => stepTime(song, b, s);
    for (const [drum, line] of Object.entries(section.drums ?? {})) {
      const own = ghostDrums && ["kick", "snare", "hat"].includes(drum) && !section.count;
      for (let s = 0; s < line.length; s++) {
        if (line[s] === "." || (drum === "crash" && !bar.first && b % 4)) continue;
        add(at(s), (k, bus, t) => DRUMS[drum](k, bus.backing, t, own ? 0.22 : 0.8));
      }
    }
    if (bar.last && section.lead) for (const s of [12, 13, 14, 15]) add(at(s), (k, bus, t) => DRUMS.snare(k, bus.backing, t, 0.25 + (s - 12) * 0.12));
    if (section.count) return;
    const { root, tones } = chordNotes(bar.chord);
    const low = 36 + root > 43 ? 24 + root : 36 + root;
    for (const [s, up] of BASS[song.bass]) {
      add(at(s), (k, bus, t) => tone(k, bus.backing, pitch(low + up), t, (15 / song.bpm) * 1.8, 0.34, { type: song.bass === "walk" ? "triangle" : "sawtooth", cutoff: 520, attack: 0.006 }));
    }
    const stabs = song.swing > 0.1 ? [2, 8, 10] : section.big ? [0, 3, 6, 10] : [4, 12];
    for (const s of stabs) {
      for (const n of tones) add(at(s), (k, bus, t) => tone(k, bus.backing, pitch(60 + (n % 12)), t, 0.2, 0.05, { type: "sawtooth", cutoff: 1900, attack: 0.006 }));
    }
    if (section.big || song.voice === "synth") {
      for (const n of tones) add(at(0), (k, bus, t) => tone(k, bus.backing, pitch(60 + (n % 12)), t, at(16) - at(0), 0.035, { type: "sawtooth", cutoff: 1100, attack: 0.2 }));
    }
  });
  for (const n of melody(song)) add(n.t, (k, bus, t) => LEADS[song.voice](k, bus.lead, pitch(n.note), t, n.dur * 0.92, 0.2));
  return events.sort((a, b) => a.t - b.t);
}

export class Band {
  /** @param {object} k the open instrument from engine/audio.js */
  constructor(k, song) {
    this.k = k;
    this.events = arrange(song, { ghostDrums: song.drummer });
    this.length = songLength(song);
    this.next = 0;
    this.out = k.ctx.createGain();
    this.out.gain.value = 0.9;
    this.out.connect(k.music);
    this.backing = k.ctx.createGain();
    this.lead = k.ctx.createGain();
    this.backing.connect(this.out);
    this.lead.connect(this.out);
    this.startAt = 0;
  }

  start(delay) {
    this.startAt = this.k.ctx.currentTime + delay;
  }

  /** What the player is hearing right now, in seconds into the song. */
  get time() {
    const { ctx } = this.k;
    return ctx.currentTime - this.startAt - (ctx.outputLatency || ctx.baseLatency || 0);
  }

  pump() {
    const edge = this.k.ctx.currentTime + AHEAD;
    while (this.next < this.events.length && this.startAt + this.events[this.next].t < edge) {
      const e = this.events[this.next++];
      const at = this.startAt + e.t;
      if (at > this.k.ctx.currentTime - 0.05) e.play(this.k, this, Math.max(at, this.k.ctx.currentTime));
    }
  }

  /** The melody drops out when a note is missed and comes back with the next hit. */
  hear(on) {
    this.lead.gain.setTargetAtTime(on ? 1 : 0.12, this.k.ctx.currentTime, 0.02);
  }

  stop() {
    this.next = this.events.length;
    this.out.gain.setTargetAtTime(0.0001, this.k.ctx.currentTime, 0.12);
    setTimeout(() => this.out.disconnect(), 900);
  }
}
