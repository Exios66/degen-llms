/** Showgirl Beat: three revue numbers, four lanes, played on the beat. */
import { createRunner } from "../engine/runner.js";
import { INK } from "../engine/paint.js";
import { REVUE } from "../beat/scenery.js";
import { BeatGame } from "../beat/stage.js";
import { REVUE_SONGS } from "../beat/songs.js";

export const BEAT_LANES = [
  { color: INK.rose, label: "D" },
  { color: INK.gold, label: "F" },
  { color: INK.lagoon, label: "J" },
  { color: INK.coral, label: "K" },
];
const KEYS = {
  d: "lane0", f: "lane1", j: "lane2", k: "lane3", 1: "lane0", 2: "lane1", 3: "lane2", 4: "lane3",
  ArrowLeft: "lane0", ArrowDown: "lane1", ArrowUp: "lane2", ArrowRight: "lane3",
};
const PADS = { left: "lane0", down: "lane1", up: "lane2", right: "lane3", lb: "lane0", lt: "lane1", rt: "lane2", rb: "lane3", x: "lane0", a: "lane1", y: "lane2", b: "lane3" };

/** @param {{ songId?: string, difficulty?: number, silent?: boolean, rate?: number }} [options] */
export function createShowgirlBeat(canvas, api, options = {}) {
  const song = REVUE_SONGS.find((s) => s.id === options.songId) ?? REVUE_SONGS[0];
  return createRunner(canvas, api, (kit) => new BeatGame(kit, {
    song, level: options.difficulty ?? 1, scenery: REVUE, lanes: BEAT_LANES, keys: KEYS, pads: PADS, silent: options.silent ?? options.auto, rate: options.rate,
  }), options);
}
