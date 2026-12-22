/** How the resort's rooms connect, and where each sits on the guest map. */
import { doorsForMap, getMapDefinition, mapIds } from "./MapData.js";

/** Position of each room on the guest map, in percent of its width and height. */
export const PLAN = {
  strip_excalibur: [10, 92], strip_luxor: [30, 92], strip_sidewalk: [52, 92], valet_garage: [73, 92],
  excalibur_courtyard: [10, 78], luxor_atrium: [30, 78], registration_lobby: [52, 78], gentlemans_club: [92, 92],
  staff_corridor: [30, 64], main_resort: [52, 64], hotel_tower: [74, 78], skyfall_lounge: [92, 78],
  foundation_room: [10, 64], high_limit_salon: [30, 50], betty_bar: [72, 62], guest_corridor: [92, 64],
  race_sports_book: [72, 50], casino_floor_south: [52, 46], guest_room: [92, 50], delano_wing: [92, 36],
  sky_bridge: [10, 36], mandalay_place: [30, 36], house_of_blues: [72, 38], hob_green_room: [72, 26], spa: [92, 22],
  convention_center: [10, 20], ultra_arena: [30, 22], mandalay_beach: [52, 22], reef_tunnel: [72, 14], shark_reef: [92, 8],
  cabana_row: [52, 8], beach_club: [31, 8], rave_stage: [11, 6],
};

export const WING_COLORS = {
  Strip: "#ff9ac0", Arrival: "#f0b95c", Casino: "#ff8a5c", Bars: "#c79bff", Hotel: "#8fb8ff",
  Pool: "#4fd6cd", Attractions: "#6fe39a", Retail: "#ffd98a", "Back of house": "#b9a9a0",
};

/** Every connection once, as pairs of room ids. */
export function connections() {
  const seen = new Set();
  const out = [];
  for (const from of mapIds()) {
    for (const { targetMap: to } of doorsForMap(from)) {
      const key = [from, to].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([from, to]);
    }
  }
  return out;
}

/** Rooms to walk through from one to another, both ends included; empty when there is no way. */
export function routeBetween(from, to) {
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const room = queue.shift();
    if (room === to) {
      const route = [];
      for (let at = to; at; at = cameFrom.get(at)) route.unshift(at);
      return route;
    }
    for (const { targetMap } of doorsForMap(room)) {
      if (cameFrom.has(targetMap)) continue;
      cameFrom.set(targetMap, room);
      queue.push(targetMap);
    }
  }
  return [];
}

export const roomName = (id) => getMapDefinition(id).label ?? id;
