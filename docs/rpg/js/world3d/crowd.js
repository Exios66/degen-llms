/** Ambient guests: scenery with legs. They never block, talk or save. */
import { randomGuest } from "../../../js/gfx/looks.js";

/** Degrees clockwise from facing the camera, as room records give them. */
export const angleOf = (degrees = 0) => (degrees * Math.PI) / 180;

/** Who a room draws when its record does not say. */
const CROWDS = {
  registration_lobby: "lobby", main_resort: "lobby", hotel_tower: "lobby", guest_corridor: "lobby", valet_garage: "lobby", delano_wing: "lobby",
  convention_center: "convention", ultra_arena: "arena", race_sports_book: "arena", mandalay_place: "mall", sky_bridge: "mall", spa: "spa",
  strip_sidewalk: "strip", strip_luxor: "strip", strip_excalibur: "strip", excalibur_courtyard: "strip", luxor_atrium: "strip", shark_reef: "strip", reef_tunnel: "strip",
};
/** What can be carried through a pose; anything not listed keeps both hands free. */
const CARRIES_IN = {
  idle: null, wave: ["bag", "camera", "towel", "suitcase"], look_up: ["bag", "camera", "suitcase", "towel"], talk: ["bag", "camera", "towel", "suitcase"],
  point: ["bag", "camera", "towel"], photo: ["bag", "camera"], phone: ["bag", "suitcase", "towel"], drink: ["bag", "towel"], sit: ["drink", "phone", "camera"], clap: ["camera"],
};

/** Whoever is at work stays when a slow computer thins the crowd: a table needs its dealer. */
const STAFF = new Set(["dealer", "concierge", "security", "valet", "chef", "housekeeper", "server", "lifeguard", "knight", "showgirl", "bride", "bridesmaid"]);
const WORK = new Set(["deal", "serve", "guard", "sweep", "tray"]);
const stays = (g) => g.keep ?? (STAFF.has(g.look?.outfit) || WORK.has(g.pose));

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
/**
 * Whether a walk goes from its last point straight to its first. Otherwise it
 * turns round at each end; a path written there and back already does both.
 */
export const closes = ({ path, loop = false }) => loop || (path.length > 2 && same(path[1], path.at(-1)));

/** @param {number} share portion of the crowd this graphics tier can afford */
export function crowdActors(mapId, crowd = [], share = 1) {
  return crowd.flatMap((g, i) => {
    if (share < 1 && !stays(g) && ((i * 7) % 10) / 10 >= share) return [];
    const leg = g.path ? (i * 3) % g.path.length : 0;
    const [x, z] = g.path?.[leg] ?? g.at;
    const pose = g.pose ?? "idle";
    return [{
      id: `guest:${i}`, guest: true, look: dress(randomGuest(g.seed ?? `${mapId}:${i}`, g.theme ?? CROWDS[mapId] ?? "casino"), g, pose),
      pose, x, z, y: g.y ?? 0, facing: angleOf(g.r), speed: 0,
      path: g.path ?? null, loop: Boolean(g.path && closes(g)), way: 1, leg, pace: g.speed ?? 1.5 + ((i * 13) % 7) / 12, wait: (i % 5) * 0.8,
    }];
  });
}

/** The stranger in what the room asks for, holding only what the pose has a hand for. */
function dress(stranger, { look = {}, y = 0, path }, pose) {
  const { carry, wheelchair, ...rest } = stranger;
  const free = look.outfit ? null : carry;
  const fits = path || !(pose in CARRIES_IN) ? Boolean(path) : !CARRIES_IN[pose] || CARRIES_IN[pose].includes(free);
  // Chairs, stools and water are no place for a wheelchair.
  const wheels = wheelchair && !look.outfit && y === 0 && (path || pose === "idle" || pose === "cheer" || pose === "clap");
  return { ...rest, ...(wheels ? { wheelchair: true } : free && fits ? { carry: free } : {}), ...look };
}

/** Walk guests along their paths, out and back unless the path is a loop, giving `player` (tiles) room to pass. */
export function walkCrowd(actors, dt, player = null) {
  for (const a of actors) {
    if (!a.path) continue;
    if (a.wait > 0) { a.wait -= dt; a.speed = 0; continue; }
    if (!a.loop && !a.path[a.leg + a.way]) a.way = -a.way;
    const to = (a.leg + a.way) % a.path.length;
    const next = a.path[to];
    const dx = next[0] - a.x;
    const dz = next[1] - a.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.06) {
      a.leg = to;
      a.wait = a.leg % 3 === 0 ? 1.6 : 0;
      continue;
    }
    if (player) {
      const px = player.x - a.x;
      const pz = player.z - a.z;
      if (Math.hypot(px, pz) < 0.8 && px * dx + pz * dz > 0) { a.speed = 0; continue; }
    }
    const step = Math.min(dist, a.pace * dt);
    a.x += (dx / dist) * step;
    a.z += (dz / dist) * step;
    a.facing = Math.atan2(dx, dz);
    a.speed = a.pace;
  }
}
