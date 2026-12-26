/**
 * The songs, written as sixteen steps to a bar, and the note charts cut from
 * them. In a melody, 1 to 9 then a to d are steps up the song's scale, a dash
 * holds the note and a dot is a rest. In drum lines any letter is a hit.
 */
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const BLUES = [0, 3, 4, 5, 7, 9, 10];
const DEGREES = "123456789abcd";

const CHORDS = { "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10] };
const NOTES = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

const DISCO = { kick: "x...x...x...x...", clap: "....x.......x...", hat: "x.x.x.x.x.x.x.x.", open: "..x...x...x...x." };
const NIGHT = { kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." };
const SWING = { kick: "x.......x.......", snare: "....x.......x...", hat: "x...x.x.x...x.x." };
const SHUFFLE = { kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." };

export const REVUE_SONGS = [
  {
    id: "feathers", title: "Feathers at Eight", feel: "Disco revue", bpm: 116, key: 69, scale: MINOR, swing: 0, voice: "brass", bass: "octaves",
    sections: {
      intro: { chords: ["Am", "Am"], drums: { kick: DISCO.kick, hat: DISCO.hat } },
      verse: {
        chords: ["Am", "Dm", "G", "C"], drums: DISCO,
        lead: ["5.3.1.3.5---3...", "6.4.2.4.6---4...", "7.5.4.5.7---8.7.", "5---3---5-------", "5.3.1.3.5---3.5.", "6.4.2.4.6---8.6.", "7.5.4.5.7.8.9.7.", "8---5---3-------"],
      },
      chorus: {
        chords: ["F", "G", "Em", "Am"], drums: { ...DISCO, crash: "x..............." }, big: true,
        lead: ["a-.a-.9.8---6...", "9-.9-.8.7---5...", "7-.7-.8.9---7...", "8.5.3.5.8-------", "a-.a-.9.8.9.a.8.", "9-.9-.8.7.8.9.7.", "7-.7-.8.9.8.7.5.", "8---5---8-------"],
      },
      bridge: {
        chords: ["Dm", "Am", "F", "Em"], drums: { kick: DISCO.kick, clap: DISCO.clap },
        lead: ["4---6---8---6---", "5---3---1---3---", "4.4.6.6.8.8.6.6.", "7.7.9.9.b.b.9.7."],
      },
    },
    form: [["intro", 2], ["verse", 8], ["chorus", 8], ["verse", 8], ["chorus", 8], ["bridge", 4], ["chorus", 8]],
  },
  {
    id: "bluehour", title: "Blue Hour Boulevard", feel: "Night drive synth", bpm: 102, key: 74, scale: MINOR, swing: 0, voice: "synth", bass: "pulse",
    sections: {
      intro: { chords: ["Dm", "Bb"], drums: { hat: NIGHT.hat } },
      verse: {
        chords: ["Dm", "Bb", "F", "C"], drums: NIGHT,
        lead: ["1--3--5-----4.3.", "6--5--3-----1...", "3--5--8-----7.5.", "4--5--4--2------", "1--3--5-----4.3.", "6--5--3---1.3.5.", "8--7--5-----3.5.", "4-----5-4-2-----"],
      },
      chorus: {
        chords: ["Dm", "Bb", "F", "C"], drums: { ...NIGHT, crash: "x...............", kick: "x..x..x.x.....x." }, big: true,
        lead: ["8---7.5.8---9---", "a---9.8.6-------", "5---8.7.5---3---", "4.5.4.2.5-------", "8---7.5.8.9.a.8.", "a---9.8.6---8---", "9.8.7.5.8---7---", "5---4---2---1---"],
      },
      bridge: {
        chords: ["Bb", "C", "Dm", "Dm"], drums: { kick: "x.......x......." },
        lead: ["6-8-a-8-6-8-a-8-", "7-9-b-9-7-9-b-9-", "8-a-c-a-8-a-c-a-", "5.5.5.5.8.8.a.a."],
      },
    },
    form: [["intro", 2], ["verse", 8], ["chorus", 8], ["bridge", 4], ["verse", 8], ["chorus", 8]],
  },
  {
    id: "lastcall", title: "Last Call Encore", feel: "Swing, and quick", bpm: 138, key: 72, scale: BLUES, swing: 0.3, voice: "brass", bass: "walk",
    sections: {
      intro: { chords: ["C7", "G7"], drums: { kick: SWING.kick, hat: SWING.hat } },
      head: {
        chords: ["C7", "F7", "C7", "C7", "F7", "F7", "C7", "A7", "Dm7", "G7", "C7", "G7"], drums: SWING,
        lead: ["5---5-6-5---3...", "4---6-8-6---4...", "5---5-6-5-3-1...", "8---7-5-7-8-....", "8-6-4-6-8---6...", "8-6-4-6-9-8-6...", "5---5-6-5---3...", "6-5-3-5-6---....", "6---4---6-8-6-4-", "7---5---7-8-7-5-", "8-7-5-3-1---3-5-", "8-------7---5---"],
      },
      shout: {
        chords: ["C7", "F7", "C7", "C7", "F7", "F7", "C7", "A7", "Dm7", "G7", "C7", "C7"], drums: { ...SWING, crash: "x...............", snare: "....x.......x.x." }, big: true,
        lead: ["8.8...8.8...7.5.", "9.9...9.9...8.6.", "8.8...8.8...7.5.", "5-6-7-8-7-6-5-3-", "8.8...9.8.6.4.6.", "8-9-8-6-4-6-8-9-", "a---8---a-8-5-3-", "6-5-3-5-6-7-8---", "9---8---6---4---", "7---5---7-8-9-7-", "8-7-6-5-4-3-2-1-", "8---....8-------"],
      },
    },
    form: [["intro", 2], ["head", 12], ["shout", 12], ["head", 8], ["shout", 12]],
  },
];

export const BLUES_SONGS = [
  {
    id: "crossroads", title: "Crossroads at Close", feel: "Slow shuffle", bpm: 92, key: 76, scale: BLUES, swing: 0.32, voice: "guitar", bass: "shuffle", drummer: true,
    sections: {
      intro: { chords: ["E7"], drums: { hat: "x...x...x...x..." }, count: true },
      verse1: { chords: ["E7", "E7", "A7", "E7"], drums: { kick: "x.......x.......", snare: "....x.......x..." }, lead: ["5---4-3-1-------", "................", "8---6-4-........", "3-1-............"] },
      verse2: { chords: ["A7", "A7", "E7", "E7"], drums: { kick: "x.......x.......", snare: "....x.......x...", hat: "..x...x...x...x." }, lead: ["4-6-8---6-------", "................", "5---4-3-1-------", "7-8-7-5-........"] },
      verse3: { chords: ["B7", "A7", "E7", "B7"], drums: SHUFFLE, lead: ["9---8-7-5-------", "8---6-4-........", "5-7-8---7-5-3-1-", "5-------........"] },
      verse4: { chords: ["E7", "A7", "B7", "E7"], drums: { kick: "x.....x.x.x.....", snare: "....x.......x.x.", hat: SHUFFLE.hat, crash: "x..............." }, lead: ["8---a-8-7-5-....", "8-9-8-6-4-------", "9-8-7-5-7-------", "8-------........"], big: true },
    },
    form: [["intro", 1], ["verse1", 4], ["verse2", 4], ["verse3", 4], ["verse4", 4]],
  },
  {
    id: "greenroom", title: "Green Room Stomp", feel: "Backbeat, medium", bpm: 118, key: 69, scale: BLUES, swing: 0.18, voice: "guitar", bass: "walk", drummer: true,
    sections: {
      intro: { chords: ["A7"], drums: { hat: "x...x...x...x..." }, count: true },
      verse1: { chords: ["A7", "D7", "A7", "A7"], drums: { kick: "x.....x.x.......", snare: "....x.......x..." }, lead: ["5-6-8---........", "8-6-4---........", "5-6-8---9-8-6-5-", "3---1---........"] },
      verse2: { chords: ["D7", "D7", "A7", "E7"], drums: { kick: "x.......x.x.....", snare: "....x.......x...", hat: "x...x...x...x..." }, lead: ["8---8-9-8-6-....", "4-6-8---........", "5---5-6-5-3-....", "7-------5-------"] },
      verse3: { chords: ["A7", "D7", "E7", "A7"], drums: { ...SHUFFLE, kick: "x.....x...x....." }, lead: ["a---9-8-........", "8-6-4-6-8-------", "7-5-7-9-........", "8-------........"] },
      verse4: { chords: ["A7", "D7", "E7", "A7"], drums: { kick: "x...x...x...x...", snare: "....x..x....x.x.", hat: SHUFFLE.hat, crash: "x..............." }, lead: ["a-9-8-6-5-6-8---", "9-8-6-4-6-8-....", "b---9---7---5---", "8---8---8-------"], big: true },
    },
    form: [["intro", 1], ["verse1", 4], ["verse2", 8], ["verse3", 4], ["verse4", 8]],
  },
  {
    id: "preacher", title: "Neon Preacher", feel: "Fast gospel stomp", bpm: 140, key: 67, scale: BLUES, swing: 0, voice: "organ", bass: "pulse", drummer: true,
    sections: {
      intro: { chords: ["G7"], drums: { hat: "x...x...x...x..." }, count: true },
      verse1: { chords: ["G7", "G7", "C7", "G7"], drums: { kick: "x...x...x...x...", snare: "....x.......x..." }, lead: ["8---8---7-5-....", "8---8---9-8-....", "6---4---6-8-....", "5-------........"] },
      verse2: { chords: ["C7", "G7", "D7", "G7"], drums: { kick: "x.....x.x.......", snare: "....x.......x...", hat: SHUFFLE.hat }, lead: ["8-6-4-6-8---....", "8-7-5-7-8---....", "9-8-7-8-9---....", "8-------5-------"] },
      verse3: { chords: ["G7", "C7", "G7", "D7"], drums: { kick: "x..x..x.x..x....", snare: "....x.......x...", hat: SHUFFLE.hat }, lead: ["a---8---a---8---", "9---8---6---4---", "8-7-5-3-5-7-8---", "9---9---9-8-7---"] },
      verse4: { chords: ["C7", "D7", "G7", "G7"], drums: { kick: "x..x..x.x..x..x.", snare: "....x..x....xx.x", hat: SHUFFLE.hat, crash: "x..............." }, lead: ["9-8-6-8-9---b---", "b-9-7-9-b---c---", "c---a---8---a---", "8-------8-------"], big: true },
    },
    form: [["intro", 1], ["verse1", 8], ["verse2", 8], ["verse3", 8], ["verse4", 8]],
  },
];

export const LEVELS = [
  { id: "matinee", name: "Matinee", text: "On the beat", lead: 2.1, points: 5000 },
  { id: "headliner", name: "Headliner", text: "Off-beats too", lead: 1.75, points: 8000 },
  { id: "encore", name: "Encore", text: "Everything, fast", lead: 1.4, points: 10_000 },
];

export const chordNotes = (name) => {
  const [, root, kind] = /^([A-G]b?)(.*)$/.exec(name);
  return { root: NOTES[root], tones: CHORDS[kind].map((n) => NOTES[root] + n) };
};

/** Seconds from the top of the song to a step, with off-beat steps pushed back by the swing. */
export function stepTime(song, bar, step) {
  const sixteenth = 15 / song.bpm;
  const swung = step % 4 === 2 ? song.swing : step % 4 === 3 ? song.swing * 0.5 : 0;
  return (bar * 16 + step + swung * 2) * sixteenth;
}

const noteOf = (song, char) => {
  const degree = DEGREES.indexOf(char);
  if (degree < 0) return null;
  return song.key + song.scale[degree % 7] + 12 * Math.floor(degree / 7);
};

/** Walk the form bar by bar. */
export function barsOf(song) {
  const bars = [];
  for (const [name, count] of song.form) {
    const section = song.sections[name];
    for (let i = 0; i < count; i++) {
      bars.push({ name, section, first: i === 0, last: i === count - 1, chord: section.chords[i % section.chords.length], lead: section.lead?.[i % section.lead.length] ?? "" });
    }
  }
  return bars;
}

export const songLength = (song) => stepTime(song, barsOf(song).length, 0);

/** Every melody note with its time, length and pitch. */
export function melody(song) {
  const notes = [];
  barsOf(song).forEach((bar, b) => {
    for (let s = 0; s < bar.lead.length; s++) {
      const note = noteOf(song, bar.lead[s]);
      if (note == null) continue;
      let held = 1;
      while (bar.lead[s + held] === "-") held += 1;
      notes.push({ t: stepTime(song, b, s), dur: stepTime(song, b, s + held) - stepTime(song, b, s), note, bar: b, step: s, big: bar.section.big });
    }
  });
  return notes;
}

/**
 * The notes a player hits: `{ t, lane }`, in time order.
 * Four lanes follow the shape of the melody; three lanes are kick, snare and hat.
 */
export function chartFor(song, level) {
  return song.drummer ? drumChart(song, level) : leadChart(song, level);
}

function leadChart(song, level) {
  const grid = [4, 2, 1][level];
  const lead = melody(song);
  const picked = lead.filter((n) => n.step % grid === 0);
  const chart = picked.map((n, i) => {
    const near = picked.slice(Math.max(0, i - 4), i + 5).map((m) => m.note);
    const lo = Math.min(...near);
    const hi = Math.max(...near);
    return { t: n.t, lane: hi === lo ? (n.bar + 1) % 4 : Math.min(3, Math.floor(((n.note - lo) / (hi - lo)) * 3.999)), note: n };
  });
  if (level < 2) return chart.map(({ t, lane }) => ({ t, lane }));
  const out = chart.map(({ t, lane }) => ({ t, lane }));
  for (const { t, lane, note } of chart) if (note.big && note.step % 8 === 0) out.push({ t, lane: (lane + 2) % 4 });
  barsOf(song).forEach((bar, b) => {
    if (bar.name === "intro") return;
    for (const step of [4, 12]) {
      const t = stepTime(song, b, step);
      if (!out.some((n) => Math.abs(n.t - t) < 0.09)) out.push({ t, lane: b % 2 ? 0 : 3 });
    }
  });
  return out.sort((a, b) => a.t - b.t || a.lane - b.lane);
}

function drumChart(song, level) {
  const out = [];
  barsOf(song).forEach((bar, b) => {
    if (bar.section.count) return;
    ["kick", "snare", "hat"].forEach((drum, lane) => {
      const line = bar.section.drums[drum] ?? "";
      for (let s = 0; s < line.length; s++) {
        if (line[s] === ".") continue;
        if (level === 0 && (lane === 2 ? !(bar.section.big && s % 8 === 6) : s % 4)) continue;
        if (level === 1 && (s % 2 || (lane === 2 && s % 4 !== 2))) continue;
        out.push({ t: stepTime(song, b, s), lane });
      }
    });
  });
  return out.sort((a, b) => a.t - b.t || a.lane - b.lane);
}
