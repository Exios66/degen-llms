/**
 * What the cameras show at an arena event. A whole class would take an hour, so
 * it is cut like a broadcast: every movement or fence for the horses you backed,
 * the telling moments for the rest. Results are already decided; this only
 * chooses which parts of them to show.
 */
import { FENCE_COUNT, JUMP_OFF_FENCES, JUDGES, MOVEMENTS } from "./equestrian.js";

/** Fences as [x, z, heading in degrees, kind], on a 70 by 42 metre ring. */
export const COURSE = [
  [-14, 13, 0, "vertical"], [10, 13, 0, "oxer"], [27, 2, 100, "wall"], [14, -5, 180, "vertical"], [-8, -5, 180, "oxer"], [-27, 1, 80, "planks"],
  [-15, 4, -25, "triple"], [5, -13, 0, "vertical"], [19, -13, 0, "oxer"], [22, 6, 145, "liverpool"], [2, 5, 180, "wall"], [-6, 13, 0, "oxer"],
];

/** Ground point and heading `s` metres past a fence (negative before it). */
export function fencePoint(fence, s) {
  const [x, z, turn] = COURSE[fence];
  const heading = (turn * Math.PI) / 180;
  return { x: x + Math.cos(heading) * s, z: z + Math.sin(heading) * s, heading };
}

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Clips for a dressage class, in the order the horses ride. */
export function dressageClips(card, backed) {
  return card.entries.flatMap((entry, turn) => {
    const { marks, percent } = card.scores[entry.number];
    const last = turn === card.entries.length - 1;
    const full = backed.has(entry.number) || last;
    const shown = card.movements.map((_, i) => i).filter((i) => full || card.movements[i] === entry.best || card.movements[i] === entry.worst || i === 6);
    return shown.map((index, k) => ({
      entry, index, movement: card.movements[index], ...MOVEMENTS[card.movements[index]],
      marks: Object.fromEntries(JUDGES.map((j, n) => [j, marks[index][n]])),
      percent: (sum(marks.slice(0, index + 1).flat()) / ((index + 1) * 50)) * 100,
      total: percent, first: k === 0, final: k === shown.length - 1, seconds: 2.5,
    }));
  });
}

/** Clips for a jumping class: first rounds, then the jump-off. */
export function jumpingClips(card, backed) {
  const rounds = new Map(card.results.map((r) => [r.entryNumber, r]));
  const ride = (entry, round, part, fences) => {
    const trouble = [...round.rails, ...(round.refusal == null ? [] : [round.refusal])];
    const wanted = part === 1 ? (backed.has(entry.number) ? 6 : 3) : 3;
    const spread = fences.filter((_, i) => i === 0 || i === fences.length - 1 || i % Math.max(1, Math.floor(fences.length / wanted)) === 1);
    const shown = fences.filter((f) => trouble.includes(f) || spread.includes(f)).slice(0, Math.max(wanted, trouble.length + 2));
    if (!shown.includes(fences.at(-1))) shown.push(fences.at(-1));
    return shown.map((fence, k) => {
      const at = fences.indexOf(fence);
      const outcome = fence === round.refusal ? "refusal" : round.rails.includes(fence) ? "down" : "clear";
      const final = k === shown.length - 1;
      return {
        entry, round: part, fence, at, outcome, first: k === 0, final, seconds: outcome === "refusal" ? 3 : 2.3,
        clock: round.timeSeconds * ((at + 0.7) / fences.length), total: round.timeSeconds,
        before: 4 * trouble.filter((f) => fences.indexOf(f) < at).length,
        faults: 4 * trouble.filter((f) => fences.indexOf(f) <= at).length + (final ? round.timeFaults ?? 0 : 0),
        down: round.rails.filter((f) => fences.indexOf(f) < at),
      };
    });
  };
  const every = Array.from({ length: FENCE_COUNT }, (_, i) => i);
  const first = card.entries.flatMap((e) => ride(e, rounds.get(e.number), 1, every));
  const again = card.entries.filter((e) => rounds.get(e.number).jumpOff).flatMap((e) => ride(e, rounds.get(e.number).jumpOff, 2, JUMP_OFF_FENCES));
  return [...first, ...again];
}

/** Numbers in order as things stand, once these entries have gone. */
export function jumpingStandings(card, gone, goneAgain) {
  const rounds = card.results.filter((r) => gone.has(r.entryNumber));
  const rank = (r) => [r.faults, r.jumpOff && goneAgain.has(r.entryNumber) ? r.jumpOff.faults * 1000 + r.jumpOff.timeSeconds : goneAgain.size && r.jumpOff ? 1e6 : r.timeSeconds + (r.jumpOff ? 1e6 : 0)];
  return rounds.map((r) => [r.entryNumber, ...rank(r)]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([n]) => n);
}

export const dressageStandings = (card, gone) => card.results.filter((n) => gone.has(n));
