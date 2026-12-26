/**
 * Who looks at whom: people who talk look at each other, somebody who comes close is noticed, and now and then a stranger is glanced at.
 * It only writes `gaze` (another actor, or null) on the actors; the figure turns eyes, head and shoulders by itself.
 */
const NEAR = 2.3; const STRANGER = 3.2; const EVERY = 0.4;
const TALKERS = new Set(["talk", "listen", "clap", "point"]);
/** Asleep, on the telephone, busy with a card or a broom: they keep their eyes on what they do. */
const BUSY = new Set(["sleep", "phone", "photo", "swim", "surf", "tumble", "paddle", "play", "look_up"]);
const TURNS = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
let wait = 0; let round = 0;

/** @param {Iterable<object>} actors as in View3D.sync @param {number} dt @param {string | null} [partner] id of whoever the player is talking with */
export function looking(actors, dt, partner = null) {
  wait -= dt; if (wait > 0) return; wait = EVERY; round += 1;
  const all = []; for (const a of actors) if (a.look && !a.object && a.visible !== false) all.push(a);
  for (let i = 0; i < all.length; i += 1) {
    const a = all[i]; a.gaze = null; if (BUSY.has(a.pose)) continue;
    const player = a.id === "player"; const way = typeof a.facing === "number" ? a.facing : TURNS[a.facing ?? "down"]; const talks = TALKERS.has(a.pose) || (player ? partner !== null : a.id === partner);
    // A glance lasts a few rounds, and each has their own times for it.
    const curious = (Math.floor(round / 6) * 7 + i * 5) % 11 < 3; let best = Infinity;
    for (const b of all) {
      if (b === a) continue; const dx = b.x - a.x; const dz = b.z - a.z; const far = Math.hypot(dx, dz); if (far > STRANGER || far < 0.2) continue;
      if (player && partner !== null) { if (b.id === partner) { a.gaze = b; break; } continue; }
      let turn = Math.atan2(dx, dz) - way; turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))); if (turn > 1.35) continue;
      const comes = b.id === "player" && far < NEAR; if (!(talks && far < NEAR) && !comes && !curious) continue;
      const rank = far + turn * 0.8 - (comes ? 0.6 : 0) - (b.id === partner ? 3 : 0); if (rank < best) { best = rank; a.gaze = b; }
    }
  }
}
