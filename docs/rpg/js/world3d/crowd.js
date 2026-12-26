/** Ambient guests: scenery with legs. They never block, talk or save. */
import { randomGuest } from "../../../js/gfx/looks.js";

/** What somebody wears instead when they sit. */
const SEATED = { gown: "suit", cocktail: "suit", bridesmaid: "suit", sundress: "tee" };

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

/** @param {number} share portion of the crowd this graphics tier can afford @param {number | null} phase part of the resort day; null brings everyone */
export function crowdActors(mapId, crowd = [], share = 1, phase = null) {
  return crowd.flatMap((g, i) => {
    if (phase != null && g.when && !g.when.includes(phase)) return [];
    if (share < 1 && !stays(g) && ((i * 7) % 10) / 10 >= share) return [];
    const leg = g.path ? (i * 3) % g.path.length : 0;
    const [x, z] = g.path?.[leg] ?? g.at;
    const pose = g.pose ?? "idle";
    return [{
      id: `guest:${i}`, guest: true, look: dress(randomGuest(g.seed ?? `${mapId}:${i}`, g.theme ?? CROWDS[mapId] ?? "casino"), g, pose),
      pose, x, z, y: g.y ?? 0, seat: g.seat, facing: angleOf(g.r), speed: 0,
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
  // Dresses are made for standing: whoever sits wears trousers.
  if (pose === "sit" || wheels) rest.outfit = SEATED[rest.outfit] ?? rest.outfit;
  return { ...rest, ...(wheels ? { wheelchair: true } : free && fits ? { carry: free } : {}), ...look };
}

/** How long the last of a crowd that turns over waits before setting out, in seconds. */
const LINGER = 26;
/**
 * A new part of the day: those whose hours are over walk to the nearest door and leave by it, those due now come in through theirs, a few at a time.
 * `due` is the crowd of the new hour, `routeTo(from, to)` gives tiles to walk ({x, y}) round the furniture, `doors` lists tiles.
 */
export function turnCrowd(actors, due, doors, routeTo) {
  const coming = new Set(due.map((a) => a.id)); let n = 0;
  const wait = () => ((n += 1) * 7.3) % LINGER;
  const gate = (a) => doors.reduce((best, d) => (Math.hypot(d.x + 0.5 - a.x, d.y + 0.5 - a.z) < Math.hypot(best.x + 0.5 - a.x, best.y + 0.5 - a.z) ? d : best), doors[0]);
  const tile = (a) => ({ x: Math.floor(a.x), y: Math.floor(a.z) });
  for (const [id, a] of actors) if (a.guest && !coming.has(id) && !a.errand?.leaves) {
    const door = gate(a); const route = routeTo(tile(a), door); a.errand = { leaves: true, route: route.length ? route : [door], wait: wait() };
  }
  for (const a of due) {
    const there = actors.get(a.id); if (there && !there.errand?.leaves) continue;
    // Somebody on the way out turns round; a stranger comes through the door.
    const goal = { x: a.x, z: a.z, y: a.y, facing: a.facing }; const door = gate(a); const from = there ?? { x: door.x + 0.5, z: door.y + 0.5, y: 0 };
    actors.set(a.id, Object.assign(a, { look: there?.look ?? a.look, x: from.x, z: from.z, y: from.y, visible: Boolean(there), errand: { goal, route: routeTo(tile(from), tile(goal)), wait: there ? 0 : wait() } }));
  }
}

/** One step of somebody on the way in or out. @returns {boolean} whether they have left the room */
function runErrand(a, dt) {
  const { errand } = a; const { route, goal } = errand;
  if (errand.wait > 0) { errand.wait -= dt; a.speed = 0; return false; }
  a.visible = true; a.y = 0;
  const next = route[0] ? { x: route[0].x + 0.5, z: route[0].y + 0.5 } : goal;
  const pace = 1.9; const dx = (next?.x ?? a.x) - a.x; const dz = (next?.z ?? a.z) - a.z; const dist = Math.hypot(dx, dz);
  if (dist > pace * dt) { a.x += (dx / dist) * pace * dt; a.z += (dz / dist) * pace * dt; a.facing = Math.atan2(dx, dz); a.speed = pace; return false; }
  if (next) { a.x = next.x; a.z = next.z; }
  if (route.length) { route.shift(); return false; }
  a.speed = 0; delete a.errand;
  if (errand.leaves) return true;
  a.y = goal.y; a.facing = goal.facing; return false;
}

/** Walk guests along their paths, out and back unless the path is a loop, giving `player` (tiles) room to pass. @returns {string[]} who has left the room */
export function walkCrowd(actors, dt, player = null) {
  const left = [];
  for (const a of actors) {
    if (a.errand) { if (runErrand(a, dt)) left.push(a.id); continue; }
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
  return left;
}
